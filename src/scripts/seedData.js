const { prisma } = require('../config/database');
const fs = require('fs');
const path = require('path');
const { Prisma } = require('@prisma/client');

/**
 * Seed the database with CSV data if table is empty
 */
async function seedData() {
  try {
    // Check if table has data
    const count = await prisma.evMetrics.count();

    if (count > 0) {
      console.log(`Database already has ${count} records. Skipping seed.`);
      return;
    }

    console.log('Database is empty. Starting to seed data from CSV...');

    // Read CSV file from backend root directory
    const csvPath = process.env.NODE_ENV === 'production' || process.env.DOCKER_ENV
      ? '/app/BMW_Aptitude_Test_Test_Data_ElectricCarData.csv'
      : path.join(__dirname, '../../BMW_Aptitude_Test_Test_Data_ElectricCarData.csv');

    if (!fs.existsSync(csvPath)) {
      throw new Error(`CSV file not found at: ${csvPath}`);
    }

    const csvData = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvData.trim().split('\n');

    // Skip header row
    const dataLines = lines.slice(1);

    const records = dataLines
      .filter((line) => line.trim() !== '') // Skip empty lines
      .map((line) => {
        // Handle CSV parsing - split by comma but be careful with quoted fields
        const fields = [];
        let currentField = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            fields.push(currentField.trim());
            currentField = '';
          } else {
            currentField += char;
          }
        }
        fields.push(currentField.trim());

        const [
          Brand,
          Model,
          AccelSec,
          TopSpeed_KmH,
          Range_Km,
          Efficiency_WhKm,
          FastCharge_KmH,
          RapidCharge,
          PowerTrain,
          PlugType,
          BodyStyle,
          Segment,
          Seats,
          PriceEuro,
          DateValue
        ] = fields;

        // Parse date (format: M/D/YY)
        let parsedDate = null;
        if (DateValue && DateValue !== '-' && DateValue.trim() !== '') {
          try {
            const dateStr = DateValue.trim();
            const parts = dateStr.split('/');
            if (parts.length === 3) {
              const month = parseInt(parts[0].trim(), 10);
              const day = parseInt(parts[1].trim(), 10);
              let year = parseInt(parts[2].trim(), 10);

              if (year < 100) {
                year = 2000 + year;
              }

              parsedDate = new Date(Date.UTC(year, month - 1, day));

              if (isNaN(parsedDate.getTime())) {
                console.warn(`Invalid date format: ${dateStr}`);
                parsedDate = null;
              }
            } else {
              console.warn(`Unexpected date format: ${dateStr}`);
            }
          } catch (e) {
            console.warn(`Error parsing date "${DateValue}":`, e.message);
            parsedDate = null;
          }
        }

        const parseIntSafe = (value) => {
          if (!value || value === '-' || value.trim() === '') return null;
          const parsed = parseInt(value);
          return isNaN(parsed) ? null : parsed;
        };

        return {
          Brand: Brand || null,
          Model: Model || null,
          AccelSec: AccelSec && AccelSec !== '-' ? new Prisma.Decimal(AccelSec) : null,
          TopSpeed_KmH: parseIntSafe(TopSpeed_KmH),
          Range_Km: parseIntSafe(Range_Km),
          Efficiency_WhKm: parseIntSafe(Efficiency_WhKm),
          FastCharge_KmH: parseIntSafe(FastCharge_KmH),
          RapidCharge: RapidCharge === 'Yes' ? 'Yes' : RapidCharge === 'No' ? 'No' : null,
          PowerTrain: PowerTrain || null,
          PlugType: PlugType || null,
          BodyStyle: BodyStyle || null,
          Segment: Segment || null,
          Seats: parseIntSafe(Seats),
          PriceEuro: PriceEuro && PriceEuro !== '-' ? new Prisma.Decimal(PriceEuro) : null,
          Date: parsedDate
        };
      });

    const batchSize = 50;
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      await prisma.evMetrics.createMany({
        data: batch,
        skipDuplicates: true
      });
      console.log(`Inserted ${Math.min(i + batchSize, records.length)}/${records.length} records...`);
    }

    console.log(`Successfully seeded ${records.length} records into EvMetrics table.`);
  } catch (error) {
    console.error('Error seeding data:', error);
    throw error;
  }
}

if (require.main === module) {
  seedData()
    .then(() => {
      console.log('Seed completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exit(1);
    });
}

module.exports = { seedData };

