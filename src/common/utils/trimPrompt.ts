export default function  trimPrompt(prompt: string) {
     console.log('Starting trim, prompt length:', prompt.length);
    const trimmedPrompt = prompt
      .split('\n') // Split into lines
      .map((line) => line.trim()) // Trim each line
      .join('\n'); // Join lines back together

      console.log('Trim completed');
    return trimmedPrompt.trim();
  }