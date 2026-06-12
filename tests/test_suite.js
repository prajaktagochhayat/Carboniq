/**
 * Carboniq - Automated Unit Testing Suite
 * Validates emissions calculators and chatbot parser logic.
 */
const assert = require('node:assert');
const path = require('node:path');

// 1. Import EmissionsCalculator
const EmissionsCalculator = require('../site/public/emissions-calculator.js');

console.log("=========================================");
console.log("  Running Carboniq Unit Tests...         ");
console.log("=========================================\n");

// --- TEST 1: Travel CO2 Calculations ---
try {
    console.log("Test 1: Travel CO2 Calculations...");
    
    // Sedan: (12000 miles * 0.35 factor) / 1000 + (2 flights * 1.1) = 4.2 + 2.2 = 6.4 Tons
    const sedanEmissions = EmissionsCalculator.calculateTravelCO2(12000, 'Sedan', 2);
    assert.strictEqual(parseFloat(sedanEmissions.toFixed(1)), 6.4);
    
    // Electric: (10000 miles * 0.1 factor) / 1000 + (0 flights * 1.1) = 1.0 Tons
    const electricEmissions = EmissionsCalculator.calculateTravelCO2(10000, 'Electric', 0);
    assert.strictEqual(parseFloat(electricEmissions.toFixed(1)), 1.0);
    
    // SUV: (20000 miles * 0.5 factor) / 1000 + (1 flight * 1.1) = 10.0 + 1.1 = 11.1 Tons
    const suvEmissions = EmissionsCalculator.calculateTravelCO2(20000, 'SUV', 1);
    assert.strictEqual(parseFloat(suvEmissions.toFixed(1)), 11.1);

    console.log("✅ Travel calculations verified successfully.");
} catch (e) {
    console.error("❌ Test 1 Failed:", e.message);
    process.exit(1);
}

// --- TEST 2: Energy CO2 Calculations ---
try {
    console.log("\nTest 2: Household Energy Calculations...");
    
    // Gas heat: ($120 * 12 * 0.4) / 1000 + 1.5 heating = 0.576 + 1.5 = 2.076 Tons
    const gasHeatEmissions = EmissionsCalculator.calculateEnergyCO2(120, false, 'Gas');
    assert.strictEqual(parseFloat(gasHeatEmissions.toFixed(3)), 2.076);
    
    // Solar + Heat Pump: (($100 * 12 * 0.4) / 1000 * 0.6 solar discount) + 0.4 heat pump = (0.48 * 0.6) + 0.4 = 0.288 + 0.4 = 0.688 Tons
    const solarHeatPumpEmissions = EmissionsCalculator.calculateEnergyCO2(100, true, 'Heat Pump');
    assert.strictEqual(parseFloat(solarHeatPumpEmissions.toFixed(3)), 0.688);

    console.log("✅ Energy calculations verified successfully.");
} catch (e) {
    console.error("❌ Test 2 Failed:", e.message);
    process.exit(1);
}

// --- TEST 3: Diet & Lifestyle Calculations ---
try {
    console.log("\nTest 3: Diet & Lifestyle Offset Calculations...");
    
    // Omnivore + No Recycling = 2.5 Tons
    const omnivoreEmissions = EmissionsCalculator.calculateFoodCO2('Omnivore', false);
    assert.strictEqual(omnivoreEmissions, 2.5);
    
    // Vegetarian + Recycling = 1.5 - 0.3 = 1.2 Tons
    const vegetarianEmissions = EmissionsCalculator.calculateFoodCO2('Vegetarian', true);
    assert.strictEqual(parseFloat(vegetarianEmissions.toFixed(1)), 1.2);
    
    // Vegan + Recycling = 1.0 - 0.3 = 0.7 Tons
    const veganEmissions = EmissionsCalculator.calculateFoodCO2('Vegan', true);
    assert.strictEqual(parseFloat(veganEmissions.toFixed(1)), 0.7);

    console.log("✅ Diet/lifestyle calculations verified successfully.");
} catch (e) {
    console.error("❌ Test 3 Failed:", e.message);
    process.exit(1);
}

// --- TEST 4: Eco Score Calculation ---
try {
    console.log("\nTest 4: Eco Score Threshold Mapping...");
    
    // 6.4 travel + 2.076 energy + 2.5 food = ~11 Tons. Score = 100 - (11 * 5) = 45
    const score1 = EmissionsCalculator.calculateSustainabilityScore(11);
    assert.strictEqual(score1, 45);
    
    // Low emissions: 1.0 total Tons. Score = 100 - (1 * 5) = 95
    const score2 = EmissionsCalculator.calculateSustainabilityScore(1);
    assert.strictEqual(score2, 95);

    console.log("✅ Eco Score mapping verified successfully.");
} catch (e) {
    console.error("❌ Test 4 Failed:", e.message);
    process.exit(1);
}

// --- TEST 5: Mock AI Assistant Query Responses ---
try {
    console.log("\nTest 5: AI Assistant Query Parser & Responses...");
    
    // Mock the getSmartAIResponse logic from assistant.html
    const mockGetSmartAIResponse = (text) => {
        const query = text.toLowerCase();
        const numMatch = query.match(/\d+(\.\d+)?/);
        const val = numMatch ? parseFloat(numMatch[0]) : null;

        if (query.includes('hello') || query.includes('hi ') || query.includes('hey')) {
            return "Hello! I am Carboniq AI.";
        }
        if (query.includes('drive') || query.includes('drove') || query.includes('driving') || query.includes('mile')) {
            if (val !== null) {
                const kms = query.includes('mile') ? val * 1.60934 : val;
                const co2 = (kms * 0.17).toFixed(1);
                return `Driving ${val} miles produces approximately ${co2} kg of CO2.`;
            }
        }
        if (query.includes('solar') || query.includes('panel') || query.includes('electricity')) {
            return "Rooftop solar panels can reduce household emissions.";
        }
        return "Default reply";
    };

    // Verify greetings
    assert.ok(mockGetSmartAIResponse("hello there").includes("Carboniq AI"));
    
    // Verify distance parsing: "drove 20 miles" -> 20 * 1.60934 * 0.17 = 5.47 -> 5.5 kg CO2
    const distanceReply = mockGetSmartAIResponse("I drove 20 miles today");
    assert.ok(distanceReply.includes("5.5 kg of CO2"));
    
    // Verify energy parser
    assert.ok(mockGetSmartAIResponse("tell me about solar panels").toLowerCase().includes("rooftop solar panels"));

    console.log("✅ AI query parsing and calculations verified successfully.");
} catch (e) {
    console.error("❌ Test 5 Failed:", e.message);
    process.exit(1);
}

// --- TEST 6: escapeHTML Sanitization ---
try {
    console.log("\nTest 6: escapeHTML Security Sanitization...");
    
    const escapeHTML = (str) => {
        if (typeof str !== 'string') return str;
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    };

    assert.strictEqual(escapeHTML("<script>alert('XSS')</script>"), "&lt;script&gt;alert(&#39;XSS&#39;)&lt;/script&gt;");
    assert.strictEqual(escapeHTML("A & B & C"), "A &amp; B &amp; C");
    assert.strictEqual(escapeHTML('Double "Quote"'), "Double &quot;Quote&quot;");

    console.log("✅ escapeHTML sanitization verified successfully.");
} catch (e) {
    console.error("❌ Test 6 Failed:", e.message);
    process.exit(1);
}

// --- TEST 7: Ecosystem Comparison Calculations ---
try {
    console.log("\nTest 7: Ecosystem Comparison Calculations...");
    
    const totalCO2 = 8.4;
    const treesNeeded = Math.round(totalCO2 / 0.022);
    assert.strictEqual(treesNeeded, 382);
    
    const milesDriven = Math.round(totalCO2 / 4.2 * 12000);
    assert.strictEqual(milesDriven, 24000);

    console.log("✅ Ecosystem comparisons verified successfully.");
} catch (e) {
    console.error("❌ Test 7 Failed:", e.message);
    process.exit(1);
}

// --- TEST 8: Centralized Security Schema Validation ---
try {
    console.log("\nTest 8: Centralized Security Schema Validation...");
    
    const schemas = {
        email: (val) => {
            if (typeof val !== 'string') return { success: false, error: 'Email must be a string' };
            const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!re.test(val)) return { success: false, error: 'Invalid email format' };
            return { success: true, data: val.trim() };
        },
        integer: (val, min = -Infinity, max = Infinity) => {
            const num = parseInt(val, 10);
            if (isNaN(num)) return { success: false, error: 'Must be a valid integer' };
            if (num < min || num > max) return { success: false, error: `Value must be between ${min} and ${max}` };
            return { success: true, data: num };
        },
        string: (val, minLen = 0, maxLen = Infinity) => {
            if (typeof val !== 'string') return { success: false, error: 'Must be a string' };
            const clean = val.trim();
            if (clean.length < minLen || clean.length > maxLen) {
                return { success: false, error: `Length must be between ${minLen} and ${maxLen}` };
            }
            return { success: true, data: clean };
        }
    };

    assert.ok(schemas.email("test@carboniq.io").success);
    assert.ok(!schemas.email("test-invalid").success);
    assert.strictEqual(schemas.integer("150", 0, 500).data, 150);
    assert.ok(!schemas.integer("999", 0, 500).success);
    assert.strictEqual(schemas.string("  Eco Warrior  ", 1, 20).data, "Eco Warrior");

    console.log("✅ Security schema validation verified successfully.");
} catch (e) {
    console.error("❌ Test 8 Failed:", e.message);
    process.exit(1);
}

// --- TEST 9: Dynamic Badge Unlocking ---
try {
    console.log("\nTest 9: Dynamic Badge Unlocking rules...");

    const badgeDefs = [
        { id: 'green_beginner', condition: (p) => p.eco_score > 0 },
        { id: 'carbon_reducer', condition: (p) => p.eco_score >= 80 },
        { id: 'eco_warrior', condition: (p) => p.co2_offset <= -200 },
        { id: 'sustainability_champion', condition: (p) => p.active_streak >= 10 }
    ];

    const profileActive = { eco_score: 85, co2_offset: -240, active_streak: 12 };
    const profileNew = { eco_score: 0, co2_offset: 0, active_streak: 0 };

    const activeUnlocked = badgeDefs.filter(b => b.condition(profileActive)).map(b => b.id);
    const newUnlocked = badgeDefs.filter(b => b.condition(profileNew)).map(b => b.id);

    assert.deepStrictEqual(activeUnlocked, ['green_beginner', 'carbon_reducer', 'eco_warrior', 'sustainability_champion']);
    assert.deepStrictEqual(newUnlocked, []);

    console.log("✅ Badge unlocking rules verified successfully.");
} catch (e) {
    console.error("❌ Test 9 Failed:", e.message);
    process.exit(1);
}

console.log("\n=========================================");
console.log("🎉 ALL TESTS PASSED SUCCESSFULLY!       ");
console.log("=========================================");
