
import { supabase } from './lib/supabase.js';

async function checkSpecificUsers() {
  const users = [36, 99, 32, 89, 96];
  console.log('--- Checking Recent Transactions for Specific Users ---');
  
  for (const userId of users) {
    const { data, error } = await supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(3);
    
    if (error) {
      console.error(`Error for user ${userId}:`, error.message);
    } else {
      console.log(`User ${userId} has ${data.length} recent rows:`);
      data.forEach(row => console.log(`  - ${row.created_at}: ${row.action}`));
    }
  }
}

checkSpecificUsers();
