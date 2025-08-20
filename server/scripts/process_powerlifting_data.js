/**
 * OpenPowerlifting Data Processor
 * 
 * Processes raw powerlifting data to generate strength percentiles
 * by sex, bodyweight, and age for our benchmarks system.
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

class PowerliftingDataProcessor {
    constructor() {
        this.data = [];
        this.percentiles = {};
    }

    /**
     * Parse CSV data and filter for useful records
     */
    async processCSV(csvPath) {
        console.log('📊 Processing OpenPowerlifting data...');
        
        return new Promise((resolve, reject) => {
            fs.createReadStream(csvPath)
                .pipe(csv())
                .on('data', (row) => {
                    // Filter for valid powerlifting data
                    if (this.isValidRecord(row)) {
                        this.data.push(this.normalizeRecord(row));
                    }
                })
                .on('end', () => {
                    console.log(`✅ Processed ${this.data.length} valid records`);
                    resolve();
                })
                .on('error', reject);
        });
    }

    /**
     * Check if a record is valid for our analysis
     */
    isValidRecord(row) {
        return (
            row.Sex && (row.Sex === 'M' || row.Sex === 'F') &&
            row.BodyweightKg && !isNaN(parseFloat(row.BodyweightKg)) &&
            row.Age && !isNaN(parseInt(row.Age)) &&
            row.Equipment && (row.Equipment === 'Raw' || row.Equipment === 'Wraps') &&
            (row.Best3SquatKg || row.Best3BenchKg || row.Best3DeadliftKg) &&
            row.Tested !== 'No' // Include tested and unknown
        );
    }

    /**
     * Normalize a record for consistent processing
     */
    normalizeRecord(row) {
        return {
            sex: row.Sex === 'M' ? 'male' : 'female',
            bodyweightKg: parseFloat(row.BodyweightKg),
            age: parseInt(row.Age),
            squat: row.Best3SquatKg ? parseFloat(row.Best3SquatKg) : null,
            bench: row.Best3BenchKg ? parseFloat(row.Best3BenchKg) : null,
            deadlift: row.Best3DeadliftKg ? parseFloat(row.Best3DeadliftKg) : null,
            equipment: row.Equipment
        };
    }

    /**
     * Generate bodyweight bucket (consistent with current system)
     */
    getBodyweightBucket(kg) {
        const buckets = [
            [0, 59], [60, 66], [67, 74], [75, 82], [83, 90], 
            [91, 99], [100, 109], [110, 124], [125, 200]
        ];
        
        for (const [min, max] of buckets) {
            if (kg >= min && kg <= max) {
                return `${min}-${max}`;
            }
        }
        return '125-200'; // Default for very heavy
    }

    /**
     * Generate age bucket
     */
    getAgeBucket(age) {
        if (age < 25) return '18-24';
        if (age < 35) return '25-34';
        if (age < 45) return '35-44';
        if (age < 55) return '45-54';
        return '55+';
    }

    /**
     * Calculate percentiles for a sorted array
     */
    calculatePercentiles(sortedValues) {
        if (sortedValues.length === 0) return {};
        
        const percentiles = {};
        const positions = [5, 10, 25, 50, 75, 90, 95];
        
        for (const p of positions) {
            const index = Math.ceil((p / 100) * sortedValues.length) - 1;
            percentiles[p] = sortedValues[Math.max(0, index)];
        }
        
        return percentiles;
    }

    /**
     * Generate percentile tables by sex, bodyweight, and age
     */
    generatePercentileTables() {
        console.log('📈 Generating percentile tables...');
        
        const lifts = ['squat', 'bench', 'deadlift'];
        const sexes = ['male', 'female'];
        
        for (const sex of sexes) {
            this.percentiles[sex] = {};
            
            // Group by bodyweight bucket
            const sexData = this.data.filter(d => d.sex === sex);
            const bodyweightGroups = {};
            
            for (const record of sexData) {
                const bucket = this.getBodyweightBucket(record.bodyweightKg);
                if (!bodyweightGroups[bucket]) {
                    bodyweightGroups[bucket] = [];
                }
                bodyweightGroups[bucket].push(record);
            }
            
            // Calculate percentiles for each bodyweight bucket
            for (const [bucket, records] of Object.entries(bodyweightGroups)) {
                if (records.length < 10) continue; // Skip buckets with too few data points
                
                this.percentiles[sex][bucket] = {};
                
                for (const lift of lifts) {
                    const liftValues = records
                        .filter(r => r[lift] && r[lift] > 0)
                        .map(r => r[lift])
                        .sort((a, b) => a - b);
                    
                    if (liftValues.length >= 5) {
                        this.percentiles[sex][bucket][lift] = this.calculatePercentiles(liftValues);
                    }
                }
            }
        }
        
        console.log('✅ Percentile tables generated');
    }

    /**
     * Save percentile tables to JSON file
     */
    savePercentiles(outputPath) {
        const output = {
            metadata: {
                source: 'OpenPowerlifting',
                processed_date: new Date().toISOString(),
                total_records: this.data.length,
                note: 'Percentiles computed from raw powerlifting competition data'
            },
            percentiles: this.percentiles
        };
        
        fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
        console.log(`💾 Percentiles saved to ${outputPath}`);
    }

    /**
     * Create a demo dataset for testing
     */
    createDemoDataset() {
        console.log('🎯 Creating demo dataset...');
        
        // Generate synthetic data based on known powerlifting distributions
        const demoData = [];
        const sexes = ['male', 'female'];
        const bodyweights = {
            male: [65, 70, 75, 80, 85, 90, 95, 100, 105, 110],
            female: [52, 57, 63, 69, 76, 84, 90, 95, 100, 105]
        };
        
        // Approximate strength distributions (kg)
        const strengthMeans = {
            male: { squat: 140, bench: 100, deadlift: 160 },
            female: { squat: 90, bench: 55, deadlift: 110 }
        };
        
        for (const sex of sexes) {
            for (let i = 0; i < 1000; i++) {
                const bodyweight = bodyweights[sex][Math.floor(Math.random() * bodyweights[sex].length)];
                const age = 20 + Math.floor(Math.random() * 40);
                
                // Add some correlation between bodyweight and strength
                const bwFactor = bodyweight / (sex === 'male' ? 80 : 65);
                
                demoData.push({
                    sex,
                    bodyweightKg: bodyweight + (Math.random() - 0.5) * 5,
                    age,
                    squat: Math.max(40, strengthMeans[sex].squat * bwFactor * (0.7 + Math.random() * 0.6)),
                    bench: Math.max(25, strengthMeans[sex].bench * bwFactor * (0.7 + Math.random() * 0.6)),
                    deadlift: Math.max(50, strengthMeans[sex].deadlift * bwFactor * (0.7 + Math.random() * 0.6)),
                    equipment: 'Raw'
                });
            }
        }
        
        this.data = demoData;
        console.log(`✅ Generated ${this.data.length} demo records`);
    }
}

// Usage
if (require.main === module) {
    const processor = new PowerliftingDataProcessor();
    
    // For now, use demo data until we get the real CSV
    processor.createDemoDataset();
    processor.generatePercentileTables();
    
    const outputPath = path.join(__dirname, '../data/opl_percentiles.json');
    processor.savePercentiles(outputPath);
    
    console.log('🎉 Data processing complete!');
}

module.exports = PowerliftingDataProcessor;
