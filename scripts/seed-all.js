const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
    const district = "Mumbai";

    // Check if FIRs exist
    const existingFirs = await prisma.fir.count();
    if (existingFirs === 0) {
        console.log("Seeding FIRs...");
        const firs = [
            { firNumber: 'FIR-2026-001', type: 'Theft', location: 'Main Market Area', district, policeStation: 'Colaba Police Station', status: 'Active', priority: 'Medium', description: 'Shoplifting reported at electronics store.', isSeeded: true },
            { firNumber: 'FIR-2026-002', type: 'Assault', location: 'Railway Station', district, policeStation: 'Bandra', status: 'Pending', priority: 'High', description: 'Altercation between two groups.', isSeeded: true },
            { firNumber: 'FIR-NEX-CYBER-88', type: 'State-Wide Crypto Heist', location: 'Digital Infrastructure', district, policeStation: 'Cyber Cell', status: 'Active', priority: 'Critical', isShared: true, sharedWith: ["Thane", "Pune"], nexusStatus: 'Technical Surveillance', description: 'Sophisticated crypto-drainer targeting high-net-worth individuals across the state.', isSeeded: true }
        ];

        for (const fir of firs) {
            await prisma.fir.create({ data: fir });
        }
        console.log("FIRs seeded.");
    }

    // Check if Patrols exist
    const existingPatrols = await prisma.patrol.count();
    if (existingPatrols === 0) {
        console.log("Seeding Patrols...");
        const patrols = [
            { name: 'Alpha Squad', area: 'Downtown Commercial', district, distance: '12 km', vehicle: 'Interceptor', status: 'Active', priority: 'Routine', isSeeded: true },
            { name: 'Bravo Unit', area: 'Highway Perimeter', district, distance: '45 km', vehicle: 'Highway Patrol VM', status: 'Scheduled', priority: 'High', isSeeded: true }
        ];

        for (const patrol of patrols) {
            await prisma.patrol.create({ data: patrol });
        }
        console.log("Patrols seeded.");
    }

    // Check if BOLOs exist
    const existingBolos = await prisma.bolo.count();
    if (existingBolos === 0) {
        console.log("Seeding BOLOs...");
        const bolos = [
            { status: 'Active', boloData: { type: 'Stolen Vehicle', details: 'MH-12-BK-5555 White Swift. Last seen NH-4.', district: 'Pune' } },
            { status: 'Active', boloData: { type: 'Missing Person', details: 'Rohan Mehta, 14, last seen near Gateway.', district: 'Mumbai' } },
            { status: 'Active', boloData: { type: 'Wanted Suspect', details: 'High-Value Target "Kali", armed and dangerous.', district: 'Thane' } }
        ];

        for (const bolo of bolos) {
            await prisma.bolo.create({ data: bolo });
        }
        console.log("BOLOs seeded.");
    }

    console.log("Seeding operational data complete!");
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
