import { TOKEN_COSTS } from './costs';

/**
 * Deducts tokens for a given action by calling the server-side deduction API.
 * 
 * @param {string} action - Must be a valid key from TOKEN_COSTS (e.g., 'SCRIPT_RESEARCH')
 * @returns {Promise<{ success: boolean, newBalance?: number, cost?: number, error?: string }>}
 */
export async function deductTokens(action, metadata = null) {
    try {
        const response = await fetch('/api/credits/deduct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, ...(metadata ? { metadata } : {}) })
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                success: false,
                error: data.error || 'Failed to deduct tokens',
                required: data.required,
                available: data.available
            };
        }

        return {
            success: true,
            newBalance: data.newBalance,
            cost: data.cost
        };
    } catch (error) {
        console.error('Token deduction error:', error);
        return {
            success: false,
            error: 'Network error during token deduction'
        };
    }
}

/**
 * Checks if the user has enough tokens for a given action.
 * Fetches the current balance and compares against the action cost.
 * 
 * @param {string} userId - The user's ID
 * @param {string} action - Must be a valid key from TOKEN_COSTS
 * @returns {Promise<{ hasEnough: boolean, balance: number, cost: number }>}
 */
export async function checkTokenBalance(userId, action) {
    const cost = TOKEN_COSTS[action];
    if (cost === undefined) {
        return { hasEnough: false, balance: 0, cost: 0, error: `Unknown action: ${action}` };
    }

    try {
        const response = await fetch(`/api/credits?userId=${userId}`);
        const data = await response.json();

        const balance = data.balance || 0;

        return {
            hasEnough: balance >= cost,
            balance,
            cost
        };
    } catch (error) {
        console.error('Balance check error:', error);
        return { hasEnough: false, balance: 0, cost };
    }
}

/**
 * Gets the cost for a specific action.
 * 
 * @param {string} action - Token cost key
 * @returns {number} The token cost
 */
export function getActionCost(action) {
    return TOKEN_COSTS[action] || 0;
}
