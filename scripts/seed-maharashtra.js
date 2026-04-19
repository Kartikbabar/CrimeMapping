const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
    console.log("Clearing existing mock data...");
    // Clear existing mock data
    await prisma.fir.deleteMany({ where: { isSeeded: true } });
    await prisma.patrol.deleteMany({ where: { isSeeded: true } });
    await prisma.police.deleteMany({ where: { isSeeded: true } });
    await prisma.bolo.deleteMany({});

    console.log("Seeding authentic Maharashtra Police data...");

    // FIRs
    const firs = [
        {
            firNumber: 'MH-MUM-2026-041', type: 'Theft', location: 'Dadar West Railway Station',
            district: 'Mumbai', policeStation: 'Shivaji Park Police Station',
            status: 'Active', priority: 'Medium',
            coordinatesLat: 19.0178, coordinatesLng: 72.8478,
            description: 'Reported theft of a two-wheeler (Honda Activa, MH-01-DX-4512) parked outside the station premises.',
            isSeeded: true
        },
        {
            firNumber: 'MH-MUM-2026-045', type: 'Assault', location: 'Bandra Reclamation',
            district: 'Mumbai', policeStation: 'Bandra Police Station',
            status: 'Pending', priority: 'High',
            coordinatesLat: 19.0433, coordinatesLng: 72.8230,
            description: 'Public assault reported near the promenade area involving two groups.',
            isSeeded: true
        },
        {
            firNumber: 'MH-PUN-2026-089', type: 'Snatching', location: 'Fergusson College Road',
            district: 'Pune', policeStation: 'Deccan Gymkhana',
            status: 'Pending', priority: 'High',
            coordinatesLat: 18.5244, coordinatesLng: 73.8413,
            description: 'Chain snatching incident reported by a senior citizen near the main market square.',
            isSeeded: true
        },
        {
            firNumber: 'MH-PUN-2026-095', type: 'Cyber Fraud', location: 'Hinjewadi IT Park',
            district: 'Pune', policeStation: 'Hinjewadi Police Station',
            status: 'Active', priority: 'Critical',
            coordinatesLat: 18.5913, coordinatesLng: 73.7389,
            description: 'Large scale phishing attack targeting IT employees in Phase 1.',
            isSeeded: true
        },
        {
            firNumber: 'MH-THA-2026-112', type: 'Economic Offence', location: 'Ghodbunder Road',
            district: 'Thane', policeStation: 'Kasarvadavali Police Station',
            status: 'Active', priority: 'High',
            coordinatesLat: 19.2678, coordinatesLng: 72.9666,
            isShared: true, sharedWith: ["Mumbai"], nexusStatus: 'Financial Inquiry',
            description: 'Fraudulent real estate investment scheme duping multiple local residents of advance booking amounts.',
            isSeeded: true
        },
        {
            firNumber: 'MH-MUM-2026-042', type: 'Public Nuisance', location: 'Marine Drive Promenade',
            district: 'Mumbai', policeStation: 'Marine Drive Police Station',
            status: 'Closed', priority: 'Low',
            coordinatesLat: 18.9431, coordinatesLng: 72.8230,
            description: 'Group of individuals causing public disturbance and playing loud music past midnight limits.',
            isSeeded: true
        }
    ];

    for (const fir of firs) {
        await prisma.fir.create({ data: fir });
    }
    console.log("Realistic FIRs seeded.");

    // Patrols
    const patrols = [
        { name: 'Night Beat - Zone 1', area: 'Fort & Colaba', district: 'Mumbai', distance: '8 km', vehicle: 'Bolero SUV', status: 'Active', priority: 'Routine', isSeeded: true },
        { name: 'Traffic Unit (Dadar)', area: 'Dadar TT Circle', district: 'Mumbai', distance: '5 km', vehicle: 'Traffic interceptor', status: 'Active', priority: 'High', isSeeded: true },
        { name: 'Highway Patrol NH48', area: 'Pune-Mumbai Expressway', district: 'Pune', distance: '60 km', vehicle: 'Highway Patrol VM', status: 'Scheduled', priority: 'High', isSeeded: true },
        { name: 'QRT South', area: 'Nariman Point', district: 'Mumbai', distance: '10 km', vehicle: 'QRT Van', status: 'Active', priority: 'Routine', isSeeded: true }
    ];

    for (const patrol of patrols) {
        await prisma.patrol.create({ data: patrol });
    }
    console.log("Realistic Patrols seeded.");

    // BOLOs
    const bolos = [
        { status: 'Active', boloData: { type: 'Hit and Run Vehicle', details: 'Black SUV, partial plate MH-01-AB, damaged front bumper. Last seen heading towards Sea Link.', district: 'Mumbai' } },
        { status: 'Active', boloData: { type: 'Missing Person', details: 'Suman Joshi, 68F, wearing blue saree. Alzheimer patient last seen near Saras Baug.', district: 'Pune' } },
        { status: 'Active', boloData: { type: 'Wanted Suspect', details: 'Suspect in local chain snatchings. Male, approx 25, riding red Pulsar.', district: 'Thane' } }
    ];

    for (const bolo of bolos) {
        await prisma.bolo.create({ data: bolo });
    }
    console.log("Realistic BOLOs seeded.");

    // Police Officers (Personnel)
    const officers = [
        {
            id: 'mumbai-comm-01', email: 'commissioner@mumbai.police.gov.in', fullName: 'Amitabh Gupta',
            badgeNumber: 'IPS-MUM-001', stationId: 'HQ-01', district: 'Mumbai', policeStation: 'Mumbai Police HQ',
            rank: 'Police Commissioner', specialization: ['Strategic Planning', 'Counter-Terrorism'],
            rating: 4.9, isSeeded: true, password: 'password123',
            pastAchievements: ['President Medal 2022', 'Special Service Medal'],
            disciplinaryRecord: []
        },
        {
            id: 'mumbai-insp-01', email: 'v.patil@mumbai.police.gov.in', fullName: 'Vijay Patil',
            badgeNumber: 'POL-MUM-8821', stationId: 'COL-01', district: 'Mumbai', policeStation: 'Colaba Police Station',
            rank: 'Senior Inspector', specialization: ['Homicide', 'Forensics'],
            rating: 4.7, isSeeded: true, password: 'password123',
            pastAchievements: ['Gallantry Award 2021'],
            disciplinaryRecord: []
        },
        {
            id: 'pune-acp-01', email: 's.deshmukh@pune.police.gov.in', fullName: 'Sanjay Deshmukh',
            badgeNumber: 'IPS-PUN-012', stationId: 'PUN-01', district: 'Pune', policeStation: 'Shivajinagar Police Station',
            rank: 'ACP', specialization: ['Cyber Crime'],
            rating: 4.8, isSeeded: true, password: 'password123',
            pastAchievements: ['Cyber Excellence Award'],
            disciplinaryRecord: []
        },
        {
            id: 'thane-si-01', email: 'r.shinde@thane.police.gov.in', fullName: 'Rahul Shinde',
            badgeNumber: 'POL-THA-4421', stationId: 'THA-07', district: 'Thane', policeStation: 'Kasarvadavali Police Station',
            rank: 'Sub-Inspector', specialization: ['Law & Order', 'Traffic'],
            rating: 4.5, isSeeded: true, password: 'password123',
            pastAchievements: ['Merit Service 2023'],
            disciplinaryRecord: []
        },
        {
            id: 'mumbai-const-01', email: 'k.bhole@mumbai.police.gov.in', fullName: 'Kailash Bhole',
            badgeNumber: 'POL-MUM-99102', stationId: 'DAB-02', district: 'Mumbai', policeStation: 'Dadar Police Station',
            rank: 'Police Constable', specialization: ['Patrol', 'Crowd Control'],
            rating: 4.6, isSeeded: true, password: 'password123',
            pastAchievements: ['Quick Response Citation'],
            disciplinaryRecord: []
        },
        {
            id: 'mumbai-psi-01', email: 'm.kulkarni@mumbai.police.gov.in', fullName: 'Meera Kulkarni',
            badgeNumber: 'POL-MUM-7721', stationId: 'MAR-01', district: 'Mumbai', policeStation: 'Marine Drive Police Station',
            rank: 'Police Sub-Inspector', specialization: ['Women Safety', 'Narcotics'],
            rating: 4.9, isSeeded: true, password: 'password123',
            pastAchievements: ['Top Investigator 2022'],
            disciplinaryRecord: []
        }
    ];

    for (const officer of officers) {
        await prisma.police.upsert({
            where: { id: officer.id },
            update: officer,
            create: officer
        });
    }
    console.log("Diverse Police Personnel seeded.");

    console.log("Authentic Maharashtra Police data seeding complete!");
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
