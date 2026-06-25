import React, { useEffect, useState } from 'react';
import localforage from 'localforage';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function App() {
    const [transactions, setTransactions] = useState([]);
    const [amount, setAmount] = useState('');
    const [mainCategory, setMainCategory] = useState('Food & Dining');
    const [subItem, setSubItem] = useState('Custom Amount');
    const [chartData, setChartData] = useState(null);
    
    // Capital Allocation Pipeline States
    const [totalCapitalPool, setTotalCapitalPool] = useState(0);
    const [capitalInput, setCapitalInput] = useState('');
    const [capitalType, setCapitalType] = useState('monthly'); 
    const [editingId, setEditingId] = useState(null);
    const [isEditingCapital, setIsEditingCapital] = useState(false);

    // Time Horizon Controls
    const [cycleDays, setCycleDays] = useState(30); 
    const [skipDaysCount, setSkipDaysCount] = useState(0); 
    const [historicalCycles, setHistoricalCycles] = useState([]);

    // Live Date Capture
    const [currentDate] = useState(new Date()); 

    const itemMenu = {
        'Food & Dining': {
            'Custom Amount': { price: '', img: '🪙' },
            'Thali Meals / Kerala Lunch': { price: '150', img: '🍛' },
            'Chicken Biryani': { price: '190', img: '🍗' },
            'Pazhampori & Beef Curry': { price: '160', img: '🍌' },
            'Chaya / Tea & Snacks': { price: '30', img: '☕' }
        },
        'Groceries & Raw Staples': {
            'Custom Amount': { price: '', img: '🪙' },
            'Matta Rice (5kg Bag)': { price: '260', img: '🌾' },
            'Fresh Eggs (Pack of 10)': { price: '70', img: '🥚' },
            'Broiler Chicken (1kg Raw)': { price: '240', img: '🥩' },
            'Kerala Coconut Oil (1L)': { price: '210', img: '🥥' },
            'Basic Veggies & Onions (2kg)': { price: '110', img: '🧅' },
            'Weekly Supermarket Provisions': { price: '1200', img: '🛒' }
        },
        'Fuel & Essentials': {
            'Custom Amount': { price: '', img: '🪙' },
            'Petrol Refuel / Top-up': { price: '100', img: '⛽' },
            'Motorcycle Chain Lube / Maintenance': { price: '250', img: '⚙️' },
            'Mobile Recharge / Data Plan': { price: '299', img: '📱' },
            'Household Utilities / Sundries': { price: '500', img: '🏠' }
        },
        'Entertainment & Lifestyle': {
            'Custom Amount': { price: '', img: '🪙' },
            'Movie Ticket (Multiplex/Theater)': { price: '170', img: '🎬' },
            'Cafe Coffee / Cold Brew': { price: '140', img: '🥤' },
            'OTT Stream Subscription (Monthly)': { price: '199', img: '📺' },
            'Gaming Arcade / Bowling': { price: '250', img: '🕹️' },
            'Weekend Dinner Outing': { price: '600', img: '🍽️' }
        }
    };

    useEffect(() => {
        localforage.getItem('rupee_ledger').then(d => d && (setTransactions(d), updateChart(d)));
        localforage.getItem('total_capital_pool').then(d => d && setTotalCapitalPool(parseFloat(d)));
        localforage.getItem('cycle_days').then(d => d && setCycleDays(parseInt(d)));
        localforage.getItem('skip_days_count').then(d => d && setSkipDaysCount(parseInt(d)));
        localforage.getItem('historical_cycles').then(d => d && setHistoricalCycles(d));
    }, []);

    const updateChart = (data) => {
        const categories = {
            'Food & Dining': { total: 0, color: '#EF4444' },
            'Groceries & Raw Staples': { total: 0, color: '#10B981' },
            'Fuel & Essentials': { total: 0, color: '#3B82F6' },
            'Entertainment & Lifestyle': { total: 0, color: '#F59E0B' }
        };
        data.forEach(item => {
            if (categories[item.mainCategory]) categories[item.mainCategory].total += parseFloat(item.amount);
        });
        setChartData({
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories).map(c => c.total),
                backgroundColor: Object.values(categories).map(c => c.color),
                borderColor: '#111827',
                borderWidth: 2
            }]
        });
    };

    const handleAddCapital = async (e) => {
        e.preventDefault();
        const inputVal = parseFloat(capitalInput);
        if (isNaN(inputVal) || inputVal <= 0) return;

        let newPoolTotal = capitalType === 'monthly' ? inputVal : totalCapitalPool + inputVal;
        setTotalCapitalPool(newPoolTotal);
        await localforage.setItem('total_capital_pool', newPoolTotal);
        setCapitalInput('');
        setIsEditingCapital(false);
    };

    const handleSubItemChange = (selectedItem) => {
        setSubItem(selectedItem);
        const targetAsset = itemMenu[mainCategory][selectedItem];
        if (targetAsset && targetAsset.price) setAmount(targetAsset.price);
        else setAmount('');
    };

    const handleMainCategoryChange = (cat) => {
        setMainCategory(cat);
        setSubItem('Custom Amount');
        setAmount('');
    };

    const handleSaveExpense = async (e) => {
        e.preventDefault();
        if (!amount) return;

        const assetContext = itemMenu[mainCategory][subItem];
        const visualIcon = assetContext ? assetContext.img : '🪙';
        const descriptionString = subItem === 'Custom Amount' ? `${mainCategory} Item` : subItem;

        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const liveTimestampDate = `${yyyy}-${mm}-${dd}`;

        let updatedList = editingId 
            ? transactions.map(item => item.id === editingId ? { ...item, amount: parseFloat(amount), mainCategory, description: descriptionString, icon: visualIcon } : item)
            : [...transactions, { amount: parseFloat(amount), mainCategory, description: descriptionString, icon: visualIcon, date: liveTimestampDate, id: Date.now() }];

        setTransactions(updatedList);
        updateChart(updatedList);
        await localforage.setItem('rupee_ledger', updatedList);
        setAmount('');
        setSubItem('Custom Amount');
        setEditingId(null);
    };

    const handleSealCurrentCycle = async () => {
        if (totalCapitalPool <= 0) return alert("You don't have any money logged to save yet!");
        const currentSnapshot = {
            id: Date.now(),
            dateString: currentDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
            allocatedBase: totalCapitalPool,
            totalSpent: totalOutflow,
            leftoverSurplus: liquidNetBalance
        };
        const updatedHistory = [currentSnapshot, ...historicalCycles];
        setHistoricalCycles(updatedHistory);
        await localforage.setItem('historical_cycles', updatedHistory);
        setTotalCapitalPool(liquidNetBalance > 0 ? liquidNetBalance : 0);
        setTransactions([]);
        await localforage.setItem('rupee_ledger', []);
        updateChart([]);
    };

    const handleClearHistory = async () => {
        const doubleCheck = window.confirm("Are you sure you want to completely erase all past months records?");
        if (!doubleCheck) return;

        setHistoricalCycles([]);
        await localforage.setItem('historical_cycles', []);
    };

    const totalOutflow = transactions.reduce((acc, curr) => acc + curr.amount, 0);
    const liquidNetBalance = totalCapitalPool - totalOutflow;
    const activePlanningTarget = liquidNetBalance > 0 ? liquidNetBalance : 0;

    const activeEarningDays = Math.max(cycleDays - skipDaysCount, 1);
    
    // Side-by-side math allowances
    const dailyFoodBudgetSafe = (activePlanningTarget * 0.45) / activeEarningDays; 
    const dailyFoodBudgetMax = activePlanningTarget / activeEarningDays;          

    const evaluateDietTier = (allowance) => {
        if (allowance >= 450) {
            return {
                label: "Premium Tier 💎",
                breakfast: "☕ Café Coffee/Cold Brew + Teashop Snacks (₹170)",
                lunch: "🍗 Premium Chicken Biryani plate (₹190)",
                dinner: "🍽️ Home Feast: Kerala Chicken Curry + Ghee Rice (~₹120 fractions)"
            };
        } else if (allowance >= 280) {
            return {
                label: "Standard Balanced Tier 🍗",
                breakfast: "☕ Hot Chaya & fresh Pazhampori/Sukhiyan (₹30)",
                lunch: "🍗 Delicious Chicken Biryani (₹190)",
                dinner: "🍌 Local Teashop Pazhampori & Beef Curry (₹160)"
            };
        } else if (allowance >= 160) {
            return {
                label: "Everyday Economy Tier 🍛",
                breakfast: "☕ Home breakfast with single Hot Chaya (₹15)",
                lunch: "🍛 Filling traditional Kerala Thali Meals (₹150)",
                dinner: "🥚 Quick Home Egg Curry + Matta Rice batch (~₹40)"
            };
        } else if (allowance >= 80) {
            return {
                label: "Tight Survival Tier 📉",
                breakfast: "🌾 Basic home breakfast or black tea",
                lunch: "🍲 Home-cooked spiced Egg Curry + Matta Rice (~₹40)",
                dinner: "🌾 Comforting warm Kanji + Vanpayar Puzhukku + Pappadam (~₹20)"
            };
        } else {
            return {
                label: "Critical Low Balance 🚨",
                breakfast: "🌾 Home grocery baseline stock only",
                lunch: "🥣 Simple hot Rice Kanji porridge with pickles (~₹15)",
                dinner: "🥣 Kanji or basic leftover home essentials"
            };
        }
    };

    const safePlan = evaluateDietTier(dailyFoodBudgetSafe);
    const splurgePlan = evaluateDietTier(dailyFoodBudgetMax);
    const monthYearHeaderString = currentDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    
    const getDaySpendingIntensity = (dayNumber) => {
        const currentYear = currentDate.getFullYear();
        const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
        const targetDateKey = `${currentYear}-${currentMonth}-${String(dayNumber).padStart(2, '0')}`;
        
        const dayTotal = transactions
            .filter(t => t.date === targetDateKey)
            .reduce((sum, currentItem) => sum + currentItem.amount, 0);

        if (dayTotal === 0) return { color: '#064E3B', cost: 0 }; 
        if (dayTotal > 300) return { color: '#7F1D1D', cost: dayTotal }; 
        return { color: '#78350F', cost: dayTotal }; 
    };

    return (
        <div style={styles.container}>
            {/* HEADER */}
            <div style={styles.header}>
                <h1 style={{margin: 0, fontSize: '32px'}}>Wallet</h1>
                <button onClick={handleSealCurrentCycle} style={styles.sealCycleButton}>🔒 Save & Reset This Month</button>
            </div>

            {/* TELEMETRY CARDS */}
            <div style={styles.telemetryStrip}>
                <div style={styles.telemetryCard}>
                    <span style={styles.telemetryLabel}>My Starting Money Pool</span>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px'}}>
                        <h2 style={{margin: 0, color: '#3B82F6', fontSize: '24px'}}>₹{totalCapitalPool.toFixed(2)}</h2>
                        <button onClick={() => { setIsEditingCapital(true); setCapitalInput(totalCapitalPool); }} style={styles.inlineButtonEdit}>Change Amount</button>
                    </div>
                </div>
                <div style={styles.telemetryCard}>
                    <span style={styles.telemetryLabel}>Total Spent So Far</span>
                    <h2 style={{...styles.telemetryValue, color: '#EF4444'}}>₹{totalOutflow.toFixed(2)}</h2>
                </div>
                <div style={styles.telemetryCard}>
                    <span style={styles.telemetryLabel}>What I Have Left to Spend</span>
                    <h2 style={{...styles.telemetryValue, color: liquidNetBalance >= 0 ? '#10B981' : '#DC2626'}}>
                        ₹{liquidNetBalance.toFixed(2)}
                    </h2>
                </div>
            </div>

            {/* DUAL PATH SIDE-BY-SIDE AI INSTRUCTOR */}
            <div style={{...styles.card, borderColor: '#60A5FA', backgroundColor: '#0B132B', borderLeftColor: '#8B5CF6'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #1F2937', paddingBottom: '12px', marginBottom: '16px'}}>
                    <span style={{fontSize: '28px'}}>🧠🤖</span>
                    <div>
                        <h3 style={{margin: 0, color: '#93C5FD'}}>Dual-Strategy AI Meal Planner</h3>
                        <span style={{fontSize: '11px', color: '#9CA3AF'}}>Comparing safe budget limits vs spending everything</span>
                    </div>
                </div>

                <div style={styles.gridRow}>
                    {/* COLUMN A: PROTECTING SAVINGS */}
                    <div style={{...styles.aiStrategyColumn, borderTopColor: '#10B981'}}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
                            <h4 style={{margin: 0, color: '#10B981'}}>🛡️ Path A: Saving Up Money</h4>
                            <span style={styles.strategyBadgeGreen}>Safe Mode</span>
                        </div>
                        <p style={{fontSize: '12px', color: '#9CA3AF', margin: '0 0 12px 0'}}>Keeps a strong backup cushion untouched for your future.</p>
                        <h2 style={{margin: '0 0 12px 0', color: '#FFF'}}>₹{dailyFoodBudgetSafe.toFixed(2)}<span style={{fontSize: '13px', color: '#9CA3AF'}}> / day</span></h2>
                        
                        <div style={styles.miniDietBadge}>{safePlan.label}</div>
                        <div style={styles.strategyMealBlock}>
                            <p style={styles.strategyMealItem}><strong>🍳 Breakfast:</strong> {safePlan.breakfast}</p>
                            <p style={styles.strategyMealItem}><strong>🍛 Lunch:</strong> {safePlan.lunch}</p>
                            <p style={styles.strategyMealItem}><strong>🍽️ Dinner:</strong> {safePlan.dinner}</p>
                        </div>
                    </div>

                    {/* COLUMN B: NOT SAVING UP MONEY */}
                    <div style={{...styles.aiStrategyColumn, borderTopColor: '#EF4444'}}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
                            <h4 style={{margin: 0, color: '#EF4444'}}>💥 Path B: Not Saving Money</h4>
                            <span style={styles.strategyBadgeRed}>Max Splurge</span>
                        </div>
                        <p style={{fontSize: '12px', color: '#9CA3AF', margin: '0 0 12px 0'}}>Spends 100% of remaining cash on meals. Zero savings left over.</p>
                        <h2 style={{margin: '0 0 12px 0', color: '#FFF'}}>₹{dailyFoodBudgetMax.toFixed(2)}<span style={{fontSize: '13px', color: '#9CA3AF'}}> / day</span></h2>
                        
                        <div style={{...styles.miniDietBadge, backgroundColor: '#7F1D1D', color: '#FCA5A5'}}>{splurgePlan.label}</div>
                        <div style={styles.strategyMealBlock}>
                            <p style={styles.strategyMealItem}><strong>🍳 Breakfast:</strong> {splurgePlan.breakfast}</p>
                            <p style={styles.strategyMealItem}><strong>🍛 Lunch:</strong> {splurgePlan.lunch}</p>
                            <p style={styles.strategyMealItem}><strong>🍽️ Dinner:</strong> {splurgePlan.dinner}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* DAILY EXPENDITURE HEATMAP */}
            <div style={styles.card}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1F2937', paddingBottom: '12px', marginBottom: '16px'}}>
                    <h3 style={{margin: 0, color: '#FFF'}}>📅 My Daily Spending Calendar</h3>
                    <span style={{fontWeight: '700', textTransform: 'uppercase', color: '#60A5FA', letterSpacing: '0.05em'}}>{monthYearHeaderString}</span>
                </div>
                
                <div style={styles.calendarGrid}>
                    {Array.from({ length: 30 }, (_, index) => {
                        const dayIndexValue = index + 1;
                        const intensityMetrics = getDaySpendingIntensity(dayIndexValue);
                        return (
                            <div key={dayIndexValue} style={{...styles.calendarDayBlock, backgroundColor: intensityMetrics.color}}>
                                <span style={styles.calendarDayNum}>{dayIndexValue}</span>
                                {intensityMetrics.cost > 0 && <span style={styles.calendarDayCost}>₹{intensityMetrics.cost.toFixed(0)}</span>}
                            </div>
                        );
                    })}
                </div>
                <div style={{display: 'flex', gap: '15px', marginTop: '16px', fontSize: '11px', color: '#9CA3AF', justifyContent: 'flex-end'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}><div style={{width: '12px', height: '12px', backgroundColor: '#064E3B', borderRadius: '3px'}}></div> No Spending (₹0)</div>
                    <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}><div style={{width: '12px', height: '12px', backgroundColor: '#78350F', borderRadius: '3px'}}></div> Light Spending</div>
                    <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}><div style={{width: '12px', height: '12px', backgroundColor: '#7F1D1D', borderRadius: '3px'}}></div> Heavy Spending (₹300+)</div>
                </div>
            </div>

            {/* HORIZON CALENDAR CONTROLS */}
            <div style={{...styles.card, borderColor: '#8B5CF6'}}>
                <h3 style={{color: '#A78BFA', marginTop: 0}}>⚙️ Days to Track & Days to Skip</h3>
                <div style={styles.form}>
                    <label style={styles.fieldLabel}>
                        How many days to track:
                        <select value={cycleDays} onChange={async (e) => { const val = parseInt(e.target.value); setCycleDays(val); await localforage.setItem('cycle_days', val); }} style={{...styles.input, marginLeft: '8px', minWidth: '100px'}}>
                            <option value={7}>7 Days (A Week)</option>
                            <option value={15}>15 Days (Half Month)</option>
                            <option value={30}>30 Days (Full Month)</option>
                        </select>
                    </label>
                    <label style={{...styles.fieldLabel, marginLeft: '20px'}}>
                        Days to skip planning (Fasting, travel, etc):
                        <input type="number" min="0" max={cycleDays - 1} value={skipDaysCount} onChange={async (e) => { const val = Math.min(parseInt(e.target.value) || 0, cycleDays - 1); setSkipDaysCount(val); await localforage.setItem('skip_days_count', val); }} style={{...styles.input, marginLeft: '8px', width: '70px', minWidth: '70px'}}/>
                    </label>
                </div>
            </div>

            {/* MONEY INFLUX CONTROLS */}
            {(totalCapitalPool === 0 || isEditingCapital) && (
                <div style={{...styles.card, borderColor: '#3B82F6'}}>
                    <h3>{isEditingCapital ? 'Update Your Total Money Pool' : 'Step 1: Add Money to Your App'}</h3>
                    <form onSubmit={handleAddCapital} style={styles.form}>
                        <input type="number" placeholder="Enter Amount (₹)" value={capitalInput} onChange={e => setCapitalInput(e.target.value)} style={styles.input}/>
                        <select value={capitalType} onChange={e => setCapitalType(e.target.value)} style={styles.input}>
                            <option value="monthly">Fresh Start (Replace Current Balance)</option>
                            <option value="extra">Extra Pocket Money (Add on Top)</option>
                        </select>
                        <button type="submit" style={styles.button}>Save Money Entry</button>
                        {isEditingCapital && <button type="button" onClick={() => setIsEditingCapital(false)} style={{...styles.button, backgroundColor: '#4B5563'}}>Cancel</button>}
                    </form>
                </div>
            )}

            {/* EXPENSE TRANSACTION MANUAL INPUTS */}
            <div style={styles.card}>
                <h3>{editingId ? 'Modify This Expense' : 'Step 2: Log an Item You Bought'}</h3>
                <form onSubmit={handleSaveExpense} style={styles.form}>
                    <select value={mainCategory} onChange={e => handleMainCategoryChange(e.target.value)} style={styles.input}>
                        <option value="Food & Dining">Food & Dining</option>
                        <option value="Groceries & Raw Staples">Groceries & Raw Staples</option>
                        <option value="Fuel & Essentials">Fuel & Essentials</option>
                        <option value="Entertainment & Lifestyle">Entertainment & Lifestyle</option>
                    </select>
                    <select value={subItem} onChange={e => handleSubItemChange(e.target.value)} style={styles.input}>
                        {Object.keys(itemMenu[mainCategory]).map(itemName => (
                            <option key={itemName} value={itemName}>
                                {itemMenu[mainCategory][itemName].img} {itemName}
                            </option>
                        ))}
                    </select>
                    <input type="number" placeholder="Cost (₹)" value={amount} onChange={e => setAmount(e.target.value)} style={styles.input}/>
                    <button type="submit" style={{...styles.button, backgroundColor: '#3B82F6'}}>{editingId ? 'Update' : 'Log Expense'}</button>
                </form>
            </div>

            {/* WORKSPACE MATRIX */}
            <div style={styles.gridRow}>
                <div style={{...styles.card, flex: 1}}>
                    <h3>Where My Money Goes</h3>
                    {chartData ? <Doughnut data={chartData} /> : <p>Add some expenses above to see your charts layout!</p>}
                </div>

                <div style={{...styles.card, flex: 1.5}}>
                    <h3>My Shopping History List</h3>
                    <div style={{maxHeight: '280px', overflowY: 'auto'}}>
                        {transactions.map(item => (
                            <div key={item.id} style={styles.ledgerRow}>
                                <div style={{display: 'flex', gap: '12px', alignItems: 'center'}}>
                                    <span style={styles.avatarVisualIcon}>{item.icon || '🪙'}</span>
                                    <div style={{display: 'flex', flexDirection: 'column'}}>
                                        <span style={{fontWeight: '700'}}>{item.description}</span>
                                        <span style={{fontSize: '11px', color: '#9CA3AF'}}>{item.mainCategory}</span>
                                        {item.date && <span style={{fontSize: '10px', color: '#60A5FA'}}>Date: {item.date}</span>}
                                    </div>
                                </div>
                                <div style={{display: 'flex', gap: '15px', alignItems: 'center'}}>
                                    <span style={{fontWeight: '800', color: '#F3F4F6'}}>₹{item.amount.toFixed(2)}</span>
                                    <button onClick={() => { setEditingId(item.id); setMainCategory(item.mainCategory); setSubItem(item.description); setAmount(item.amount); }} style={styles.btnEdit}>Edit</button>
                                    <button onClick={async () => { const updated = transactions.filter(t => t.id !== item.id); setTransactions(updated); updateChart(updated); await localforage.setItem('rupee_ledger', updated); }} style={styles.btnDelete}>Remove</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            
            {/* HISTORY SECTION */}
            {historicalCycles.length > 0 && (
                <div style={styles.card}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '1px solid #1F2937', paddingBottom: '10px'}}>
                        <h3 style={{color: '#60A5FA', margin: 0}}>📚 My Past Months Records</h3>
                        <button onClick={handleClearHistory} style={styles.clearHistoryButton}>🗑️ Erase All Records</button>
                    </div>
                    <div style={{display: 'flex', gap: '16px', flexWrap: 'wrap'}}>
                        {historicalCycles.map(cycle => (
                            <div key={cycle.id} style={styles.historyBubbleCard}>
                                <span style={{fontSize: '12px', color: '#9CA3AF', fontWeight: 'bold'}}>{cycle.dateString}</span>
                                <h4 style={{margin: '8px 0 4px 0'}}>Start: ₹{cycle.allocatedBase.toFixed(0)}</h4>
                                <p style={{margin: 0, fontSize: '13px', color: '#F87171'}}>Spent: ₹{cycle.totalSpent.toFixed(0)}</p>
                                <p style={{margin: '4px 0 0 0', fontSize: '13px', color: '#34D399', fontWeight: '600'}}>Saved: ₹{cycle.leftoverSurplus.toFixed(0)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

const styles = {
    container: { padding: '40px', fontFamily: 'system-ui, sans-serif', backgroundColor: '#090D16', color: '#fff', minHeight: '100vh' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '1px solid #1F2937', paddingBottom: '25px', flexWrap: 'wrap', gap: '15px' },
    sealCycleButton: { backgroundColor: '#8B5CF6', color: '#FFF', border: 'none', padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' },
    clearHistoryButton: { backgroundColor: '#475569', color: '#F87171', border: '1px solid #EF4444', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
    telemetryStrip: { display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' },
    telemetryCard: { flex: '1 1 200px', backgroundColor: '#111827', border: '1px solid #1F2937', padding: '16px', borderRadius: '12px' },
    telemetryLabel: { fontSize: '11px', color: '#9CA3AF', textTransform: 'uppercase', tracking: '0.05em', fontWeight: '600' },
    telemetryValue: { margin: '6px 0 0 0', fontSize: '24px', fontWeight: '800' },
    card: { backgroundColor: '#111827', border: '1px solid #1F2937', borderRadius: '14px', padding: '24px', marginBottom: '24px', borderLeft: '4px solid #1F2937' },
    aiStrategyColumn: { flex: '1 1 300px', backgroundColor: '#111827', border: '1px solid #1F2937', borderTop: '4px solid #fff', borderRadius: '12px', padding: '16px' },
    strategyBadgeGreen: { backgroundColor: '#064E3B', color: '#A7F3D0', fontSize: '11px', fontWeight: '700', padding: '4px 8px', borderRadius: '4px' },
    strategyBadgeRed: { backgroundColor: '#7F1D1D', color: '#FCA5A5', fontSize: '11px', fontWeight: '700', padding: '4px 8px', borderRadius: '4px' },
    miniDietBadge: { display: 'inline-block', backgroundColor: '#1E3A8A', color: '#93C5FD', padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', marginBottom: '12px' },
    strategyMealBlock: { display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#1F2937', padding: '12px', borderRadius: '8px' },
    strategyMealItem: { fontSize: '13px', color: '#E5E7EB', margin: 0, lineHeight: '1.4' },
    calendarGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(65px, 1fr))', gap: '8px', marginTop: '12px' },
    calendarDayBlock: { border: '1px solid #2D3748', borderRadius: '8px', padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: '50px', justifyContent: 'space-between' },
    calendarDayNum: { fontSize: '12px', fontWeight: 'bold', color: '#A0AEC0', alignSelf: 'flex-start' },
    calendarDayCost: { fontSize: '11px', fontWeight: '800', color: '#FFF', backgroundColor: 'rgba(0,0,0,0.3)', padding: '2px 4px', borderRadius: '4px', width: '100%', textAlign: 'center', marginTop: '4px' },
    gridRow: { display: 'flex', gap: '24px', flexWrap: 'wrap' },
    form: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '10px' },
    fieldLabel: { fontSize: '14px', fontWeight: '600', color: '#E5E7EB', display: 'flex', alignItems: 'center' },
    input: { padding: '10px 14px', borderRadius: '8px', border: '1px solid #374151', backgroundColor: '#1F2937', color: '#fff', fontSize: '15px', minWidth: '180px' },
    button: { padding: '11px 20px', backgroundColor: '#10B981', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
    blueprintOutputGrid: { display: 'flex', gap: '20px', flexWrap: 'wrap', marginTop: '20px' },
    blueprintCard: { flex: '1 1 100%', backgroundColor: '#111827', padding: '20px', borderRadius: '12px', border: '1px solid #374151' },
    ledgerRow: { display: 'flex', justifyContent: 'space-between', padding: '12px', borderBottom: '1px solid #1F2937', alignItems: 'center' },
    avatarVisualIcon: { fontSize: '24px', backgroundColor: '#1F2937', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' },
    btnEdit: { backgroundColor: '#D97706', border: 'none', color: '#fff', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
    btnDelete: { backgroundColor: '#DC2626', border: 'none', color: '#fff', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
    historyBubbleCard: { backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '10px', padding: '14px', flex: '1 1 180px', minWidth: '160px' }
};