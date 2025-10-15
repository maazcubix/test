import { spawn } from 'child_process';
import 'dotenv/config';
import { WebhookEvents } from 'src/stripe/utils/subscription-plans';

const port = process.env.PORT || 3000;
const events = [
    WebhookEvents.SUBSCRIPTION_CREATED,
    WebhookEvents.SUBSCRIPTION_UPDATED,
    WebhookEvents.SUBSCRIPTION_DELETED,
];
const stripe = spawn('stripe', [
    'listen',
    '--forward-to',
    `localhost:${port}/api/stripe/webhook`,
    '--events',
    events.join(','),
]);

stripe.stdout.on('data', (data) => {
    console.log(`stdout: ${data}`);
});

stripe.stderr.on('data', (data) => {
    console.error(`stderr: ${data}`);
});

stripe.on('close', (code) => {
    console.log(`child process exited with code ${code}`);
});
