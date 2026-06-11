/**
 * Carboniq - Shared Emissions & Sustainability Score Calculations
 * Evaluates transport, energy, and diet footprint factors.
 */
const EmissionsCalculator = {
    /**
     * Calculates travel CO2 emissions in tons per year.
     * @param {number} mileage - Annual miles traveled by road.
     * @param {string} activeVehicle - Vehicle type ('Electric', 'Sedan', 'SUV', 'Motorbike').
     * @param {number} flights - Short-haul flights per year.
     * @returns {number} Travel emissions in tons CO2.
     */
    calculateTravelCO2: function(mileage, activeVehicle, flights) {
        let vehicleFactor = 0.35; // default to Sedan
        if (activeVehicle === 'Electric') vehicleFactor = 0.1;
        else if (activeVehicle === 'SUV') vehicleFactor = 0.5;
        else if (activeVehicle === 'Motorbike') vehicleFactor = 0.2;
        
        return (mileage * vehicleFactor) / 1000 + (flights * 1.1);
    },

    /**
     * Calculates household energy emissions in tons per year.
     * @param {number} electricityBill - Monthly electricity bill in USD.
     * @param {boolean} hasSolar - Solar panel installation status.
     * @param {string} activeHeat - Heating source text (containing 'Electric', 'Heat Pump', or others).
     * @returns {number} Household emissions in tons CO2.
     */
    calculateEnergyCO2: function(electricityBill, hasSolar, activeHeat) {
        let energyCO2 = (electricityBill * 12 * 0.4) / 1000;
        if (hasSolar) {
            energyCO2 *= 0.6; // 40% reduction
        }
        
        let heatingCO2 = 1.5; // default to Gas
        const normalizedHeat = (activeHeat || '').toLowerCase();
        if (normalizedHeat.includes('electric')) {
            heatingCO2 = 1.2;
        } else if (normalizedHeat.includes('heat pump') || normalizedHeat.includes('heat_pump')) {
            heatingCO2 = 0.4;
        }
        
        return energyCO2 + heatingCO2;
    },

    /**
     * Calculates dietary & lifestyle emissions in tons per year.
     * @param {string} activeDiet - Dietary choice ('Omnivore', 'Vegetarian', 'Vegan').
     * @param {boolean} isRecycler - Recycling status.
     * @returns {number} Diet/lifestyle emissions in tons CO2.
     */
    calculateFoodCO2: function(activeDiet, isRecycler) {
        let finalFoodCO2 = 2.5; // default to Omnivore
        if (activeDiet === 'Vegetarian') finalFoodCO2 = 1.5;
        else if (activeDiet === 'Vegan') finalFoodCO2 = 1.0;

        let recyclingOffset = 0;
        if (isRecycler) {
            recyclingOffset = -0.3;
        }
        
        return Math.max(0.1, finalFoodCO2 + recyclingOffset);
    },

    /**
     * Calculates the composite Sustainability Eco Score (0 to 100).
     * @param {number} totalCO2 - Sum of all emissions in tons CO2.
     * @returns {number} Sustainability score.
     */
    calculateSustainabilityScore: function(totalCO2) {
        return Math.max(0, Math.min(100, Math.round(100 - (totalCO2 * 5))));
    }
};

// Export module for Node.js unit testing, otherwise expose globally to the window
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmissionsCalculator;
} else {
    window.EmissionsCalculator = EmissionsCalculator;
}
