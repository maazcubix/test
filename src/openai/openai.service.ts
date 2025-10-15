import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ModelClient, { isUnexpected } from '@azure-rest/ai-inference';
import { AzureKeyCredential } from '@azure/core-auth';
import { encode } from 'gpt-3-encoder';
import axios from 'axios';

@Injectable()
export class OpenAIService {
    private openaiClient;
    private perplexityClient;
    private isProd: boolean;
    private openAiModel: string;
    private perplexityModel: string;

    private openAiModelEndpoint: string = 'https://models.github.ai/inference';
    private perplexityApiBase: string = 'https://api.perplexity.ai';

    private lastTokensRemaining: number = 0;
    private lastRequestsRemaining: number = 0;

    constructor(private configService: ConfigService) {
        this.isProd = this.configService.get<string>('IS_PROD') === 'true';
        this.openAiModel =
            this.configService.get<string>('OPENAI_MODEL') || 'gpt-4.1';
        this.perplexityModel =
            this.configService.get<string>('PERPLEXITY_MODEL') || 'sonar-pro';

        if (this.isProd) {
            // Initialize your Perplexity API client here
            const perplexityApiKey =
                this.configService.get<string>('PERPLEXITY_API_KEY');
            if (!perplexityApiKey) {
                throw new Error(
                    'PERPLEXITY_API_KEY environment variable is required for production',
                );
            }
            this.perplexityClient = axios.create({
                baseURL: this.perplexityApiBase,
                headers: {
                    Authorization: `Bearer ${perplexityApiKey}`,
                    'Content-Type': 'application/json',
                },
                // timeout
                timeout: 120000,
            });
        } else {
            // Initialize OpenAI (GitHub-based) client
            const githubToken = this.configService.get<string>(
                'OPENAI_AI_GITHUB_TOKEN',
            );
            if (!githubToken) {
                throw new Error(
                    'OPENAI_AI_GITHUB_TOKEN environment variable is required',
                );
            }
            console.log(
                'Initializing OpenAI client with GitHub token:',
                githubToken ? 'Token provided' : 'Token missing',
            );
            this.openaiClient = ModelClient(
                this.openAiModelEndpoint,
                new AzureKeyCredential(githubToken),
            );
        }
    }

    async getCompletion(
        prompt: string,
        model = this.isProd ? this.perplexityModel : 'gpt-4.1',
        abortSignal?: AbortSignal,
    ): Promise<string> {
        if (this.isProd) {
            return this.callPerplexity(prompt, model, abortSignal);
        } else {
            return this.callOpenAI(prompt, model, abortSignal);
        }
    }

    private async callOpenAI(
        prompt: string,
        model: string,
        abortSignal?: AbortSignal,
    ): Promise<string> {
        const mode = this.isProd ? 'PRODUCTION' : 'DEVELOPEMENT | STAGING';
        console.log();
        console.log('*************IN ' + mode + ' MODE*************');
        try {
            console.log('Starting OpenAI request...');
            console.log('Prompt length:', prompt.length);
            console.log('Model:', model);

            const response = await this.openaiClient
                .path('/chat/completions')
                .post({
                    body: {
                        messages: [
                            {
                                role: 'system',
                                content:
                                    'You are a professional blog writer that creates comprehensive, SEO-optimized blog posts in JSON format.',
                            },
                            { role: 'user', content: prompt },
                        ],
                        max_tokens: 1500,
                        temperature: 0.7,
                        top_p: 1,
                        model: model,
                    },
                    timeout: 120000, //  2 minutes
                    abortSignal: abortSignal,
                });

            console.log('OpenAI request completed');
            console.log('Response status:', response.status);

            if (isUnexpected(response)) {
                console.error('OpenAI API returned an error:', response);
                console.error('Error status:', response.status);
                console.error('Error body:', response.body);
                throw new Error(`OpenAI API error: ${response.status}`);
            }

            //  read Azure rate-limit headers ---
            const headers = response.headers as Record<
                string,
                string | undefined
            >;
            const tokensLeft = headers['x-ratelimit-remaining-tokens'];
            const reqsLeft = headers['x-ratelimit-remaining-requests'];

            this.lastTokensRemaining = parseInt(tokensLeft) || 0;
            this.lastRequestsRemaining = parseInt(reqsLeft) || 0;

            const systemPrompt =
                'You are a professional blog writer that creates comprehensive, SEO-optimized blog posts in JSON format.';
            const inputTokens =
                encode(systemPrompt).length + encode(prompt).length;
            console.log('Input token count:', inputTokens);

            // CHECK LIMITS:
            if (this.lastTokensRemaining < 1000) {
                console.warn(
                    'Low token limit remaining:',
                    this.lastTokensRemaining,
                );
            }

            if (this.lastRequestsRemaining < 10) {
                console.warn(
                    'Low request limit remaining:',
                    this.lastRequestsRemaining,
                );
            }

            console.log('OpenAI request successful, returning content');

            //  null/undefined checks
            if (!response.body) {
                throw new Error('Response body is undefined');
            }

            // Check if response.body is a string and parse it
            let parsedBody;
            if (typeof response.body === 'string') {
                try {
                    parsedBody = JSON.parse(response.body);
                    console.log('Parsed response body from JSON string');
                } catch (parseError) {
                    console.error(
                        'Failed to parse response body as JSON:',
                        parseError,
                    );
                    console.error('Raw response body:', response.body);
                    throw new Error('Response body is not valid JSON');
                }
            } else {
                parsedBody = response.body;
            }

            if (!parsedBody.choices) {
                console.error(
                    'Parsed body structure:',
                    JSON.stringify(parsedBody, null, 2),
                );
                throw new Error('Response body.choices is undefined');
            }

            if (
                !Array.isArray(parsedBody.choices) ||
                parsedBody.choices.length === 0
            ) {
                console.error(
                    'Parsed body structure:',
                    JSON.stringify(parsedBody, null, 2),
                );
                throw new Error(
                    'Response body.choices is not a valid array or is empty',
                );
            }

            if (!parsedBody.choices[0]) {
                console.error(
                    'Parsed body structure:',
                    JSON.stringify(parsedBody, null, 2),
                );
                throw new Error('Response body.choices[0] is undefined');
            }

            if (!parsedBody.choices[0].message) {
                console.error(
                    'Parsed body structure:',
                    JSON.stringify(parsedBody, null, 2),
                );
                throw new Error(
                    'Response body.choices[0].message is undefined',
                );
            }

            const content = parsedBody.choices[0].message.content;

            // Count output tokens
            const outputTokens = encode(content).length;
            console.log('Output token count:', outputTokens);

            if (typeof content !== 'string') {
                console.error('Content type:', typeof content);
                console.error('Content value:', content);
                throw new Error(
                    `Expected string content, got ${typeof content}`,
                );
            }

            console.log('Tokens remaining this minute:', tokensLeft);
            console.log('Requests remaining this minute:', reqsLeft);
            console.log('Output content:', content);
            return content || '';
        } catch (error) {
            console.error('OpenAI service error:', error);
            console.error('Error name:', error.name);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);

            // Re-throw the error so the caller can handle it properly
            throw error;
        }
    }

    private async callPerplexity(
        prompt: string,
        model: string,
        abortSignal?: AbortSignal,
    ): Promise<string> {
        if (!this.perplexityClient) {
            throw new Error('Perplexity client not initialized');
        }
        console.log('*************IN PRODUCTION MODE*************');
        try {
            const payload = {
                model,
                messages: [
                    {
                        role: 'system',
                        content:
                            'You are a professional blog writer that creates comprehensive, SEO-optimized blog posts in JSON format.',
                    },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.7,
                max_tokens: 4000,
            };

            const resp = await this.perplexityClient.post(
                '/chat/completions',
                payload,
                {
                    signal: abortSignal as any,
                },
            );

            if (!resp || !resp.data) {
                throw new Error('Empty response from Perplexity API');
            }

            // Perplexity mirrors OpenAI response format: resp.data.choices[0].message.content
            const parsed = resp.data;
            if (
                !parsed.choices ||
                !Array.isArray(parsed.choices) ||
                parsed.choices.length === 0
            ) {
                console.error(
                    'Perplexity response shape:',
                    JSON.stringify(parsed, null, 2),
                );
                throw new Error('Invalid Perplexity response: missing choices');
            }

            const content =
                parsed.choices[0].message?.content ??
                parsed.choices[0]?.text ??
                '';
            if (typeof content !== 'string') {
                throw new Error('Unexpected Perplexity content type');
            }
            return content;
        } catch (err: any) {
            // surface useful debugging info
            console.error(
                'Perplexity API error:',
                err?.response?.status,
                err?.response?.data || err.message,
            );
            throw err;
        }
    }
}
