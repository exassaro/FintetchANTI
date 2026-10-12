// Shared by ChatbotPage, ReviewPage, the demo data source and
// scripts/generate-demo-fixtures.mjs (keep this file plain JS, no imports).
export const SUGGESTIONS = [
    'What is the total GST liability?',
    'List the top 5 vendors by spend',
    'Which transactions have the highest anomaly score?',
    'How many low confidence transactions are there?',
    'Show me the GST slab distribution',
];

// Prompts sent by "Explain with AI" in the review queue
export const EXPLAIN_PROMPTS = {
    anomaly: 'Explain this anomaly in detail.',
    low_confidence: 'Explain why this item has a low confidence GST classification.',
};
