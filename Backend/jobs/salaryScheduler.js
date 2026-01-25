const cron = require('node-cron');
const Employee = require('../models/Employee');
const Transaction = require('../models/Transaction');

// Run on the 1st of every month at 00:01 AM
// Cron format: minute hour day-of-month month day-of-week
// '1 0 1 * *' = At 00:01 on day-of-month 1
const monthlySalaryCron = cron.schedule('1 0 1 * *', async () => {
    console.log('🔄 Running monthly salary job...');
    
    try {
        const employees = await Employee.find();
        let successCount = 0;
        let errorCount = 0;
        
        for (const employee of employees) {
            try {
                const balanceBefore = employee.balance;
                employee.balance += employee.baseSalary;
                await employee.save();
                
                // Create transaction record
                const transaction = new Transaction({
                    employeeId: employee._id,
                    type: 'salary',
                    amount: employee.baseSalary,
                    balanceBefore: balanceBefore,
                    balanceAfter: employee.balance,
                    description: `Monthly salary added (Automated) - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
                    createdBy: null // Automated, no user
                });
                await transaction.save();
                
                successCount++;
                console.log(`✅ Salary added for ${employee.name}: ₹${employee.baseSalary}`);
            } catch (err) {
                errorCount++;
                console.error(`❌ Error adding salary for ${employee.name}:`, err);
            }
        }
        
        console.log(`📊 Monthly salary job completed: ${successCount} success, ${errorCount} errors`);
        
        if (errorCount > 0) {
            console.error(`⚠️ ${errorCount} employees had salary processing errors`);
        }
    } catch (err) {
        console.error('❌ Error in monthly salary job:', err);
    }
}, {
    scheduled: true,
    timezone: "Asia/Kolkata" // Adjust to your timezone
});

module.exports = { monthlySalaryCron };
