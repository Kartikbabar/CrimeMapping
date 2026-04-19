const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MAHARASHTRA_DISTRICTS = {
  "Mumbai": { ps: ["Colaba", "Marine Drive", "Dadar", "Worli", "Bandra", "Juhu", "Borivali", "Andheri"], lat: 18.9400, lng: 72.8450 },
  "Pune": { ps: ["Shivajinagar", "Hinjewadi", "Kothrud", "Hadapsar"], lat: 18.5204, lng: 73.8567 },
  "Thane": { ps: ["Naupada", "Wagle Estate", "Kalyan", "Majiwada"], lat: 19.2183, lng: 72.9781 },
  "Nagpur": { ps: ["Sadar", "Sitabuldi", "Dhantoli", "Nandanvan"], lat: 21.1458, lng: 79.0882 },
  "Nashik": { ps: ["Panchavati", "Sarkarwada", "Ambad", "Indira Nagar"], lat: 19.9975, lng: 73.7898 },
  "Chhatrapati Sambhajinagar": { ps: ["Kranti Chowk", "Waluj", "City Chowk", "Cidco"], lat: 19.8762, lng: 75.3433 },
  "Solapur": { ps: ["Sadabazar", "Vijapur Naka", "Fauzdar Chawadi"], lat: 17.6599, lng: 75.9064 },
  "Amravati": { ps: ["City Kotwali", "Gadge Nagar", "Frezerpura"], lat: 20.9320, lng: 77.7523 },
  "Kolhapur": { ps: ["Shahupuri", "Rajaram Puri", "Juna Rajwada"], lat: 16.7050, lng: 74.2433 },
  "Akola": { ps: ["City Kotwali", "Civil Lines", "Ramtek Pura"], lat: 20.7002, lng: 77.0082 },
  "Jalgaon": { ps: ["City PS", "Shani Peth", "Ramanand Nagar"], lat: 21.0077, lng: 75.5626 },
  "Ahilyanagar": { ps: ["Kotwali", "Tofkhana", "Camp PS"], lat: 19.0948, lng: 74.7480 },
  "Latur": { ps: ["Gandhi Chowk", "Shivaji Nagar", "MIDC Latur"], lat: 18.4088, lng: 76.5604 },
  "Dhule": { ps: ["City PS", "Azad Nagar", "Deopur PS"], lat: 20.9042, lng: 74.7749 },
  "Nanded": { ps: ["Itwara", "Vazirabad", "Bhagya Nagar"], lat: 19.1383, lng: 77.3210 },
  "Satara": { ps: ["Satara City", "Satara Taluka", "Koregaon"], lat: 17.6805, lng: 73.9918 },
  "Chandrapur": { ps: ["City PS", "Ramnagar", "Urjanagar"], lat: 19.9510, lng: 79.2961 },
  "Ratnagiri": { ps: ["Ratnagiri City", "Sangameshwar", "Lanja"], lat: 16.9902, lng: 73.3120 },
  "Palghar": { ps: ["Palghar City", "Vasai", "Virar", "Dahanu"], lat: 19.6936, lng: 72.7655 },
  "Raigad": { ps: ["Alibag", "Panvel", "Karjat"], lat: 18.6414, lng: 72.8722 },
  "Buldhana": { ps: ["Buldhana City", "Shegaon", "Khamgaon"], lat: 20.5310, lng: 76.1850 },
  "Beed": { ps: ["Beed City", "Parli", "Majalgaon"], lat: 18.9891, lng: 75.7601 },
  "Gadchiroli": { ps: ["Gadchiroli City", "Aheri", "Armori"], lat: 20.1848, lng: 79.9948 },
  "Gondia": { ps: ["Gondia City", "Arjuni Morgaon", "Tiroda"], lat: 21.4624, lng: 80.2209 },
  "Jalna": { ps: ["Jalna City", "Kadirabad", "Ambad"], lat: 19.8297, lng: 75.8800 },
  "Dharashiv": { ps: ["Osmanabad City", "Tuljapur", "Umarga"], lat: 18.1861, lng: 76.0419 },
  "Parbhani": { ps: ["Parbhani City", "Gangakhed", "Selu"], lat: 19.2644, lng: 76.7765 },
  "Sangli": { ps: ["Sangli City", "Miraj City", "Vishrambag"], lat: 16.8524, lng: 74.5815 },
  "Sindhudurg": { ps: ["Kudal", "Kankavli", "Sawantwadi"], lat: 16.0350, lng: 73.6840 },
  "Washim": { ps: ["Washim City", "Risod", "Karanja"], lat: 20.1011, lng: 77.1332 },
  "Yavatmal": { ps: ["Yavatmal City", "Pusad", "Wani"], lat: 20.3892, lng: 78.1307 },
  "Wardha": { ps: ["Wardha City", "Hinganghat", "Arvi"], lat: 20.7370, lng: 78.6120 },
  "Bhandara": { ps: ["Bhandara City", "Tumsar", "Sakoli"], lat: 21.1710, lng: 79.6460 },
  "Nandurbar": { ps: ["Nandurbar City", "Shahada", "Navapur"], lat: 21.3740, lng: 74.2390 },
  "Hingoli": { ps: ["Hingoli City", "Basmath", "Kalamnuri"], lat: 19.7140, lng: 77.1000 }
};

const policeFirstNames = ["Rajesh", "Sanjay", "Amit", "Vikram", "Anil", "Sunil", "Arun", "Nitin", "Vijay", "Manoj", "Pradeep", "Suresh", "Rahul", "Deepak", "Santosh", "Ashok", "Kishore", "Dilip", "Prakash", "Gajanan"];
const policeLastNames = ["Deshmukh", "Patil", "Pawar", "Shinde", "Kulkarni", "More", "Gaware", "Jadhav", "Kadam", "Mane", "Bhosale", "Gaikwad", "Sawant", "Mohite", "Thakur", "Rane", "Salunkhe", "Vichare", "Suryavanshi", "Kale"];
const citizenFirstNames = ["Rohan", "Priya", "Anjali", "Suresh", "Meena", "Rahul", "Swati", "Amol", "Kunal", "Tanvi", "Sagar", "Pooja", "Vishal", "Sneha", "Kiran", "Yogesh", "Preeti", "Gautam", "Neha", "Mitesh"];
const ranks = ["Police Constable", "Head Constable", "Assistant Sub-Inspector", "Sub-Inspector", "Inspector", "Senior Inspector", "Assistant Commissioner", "Deputy Commissioner"];
const crimeTypes = ["Vehicle Theft", "Armed Robbery", "Cyber Fraud", "Public Assault", "Night Burglary", "Narcotics Possession", "Illegal Gambling", "White Collar Crime"];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  console.log("INITIALIZING STATE-WIDE SEEDING: Maharashtra Strategic Uplink...");
  
  // PURGE ALL
  await prisma.fir.deleteMany({});
  await prisma.police.deleteMany({});
  await prisma.citizen.deleteMany({});
  await prisma.patrol.deleteMany({});
  await prisma.bolo.deleteMany({});
  await prisma.complaint.deleteMany({});
  
  const allOfficers = [];
  const allCitizens = [];

  for (const [district, info] of Object.entries(MAHARASHTRA_DISTRICTS)) {
    console.log(`> Seeding District: ${district}...`);

    // 1. SEED CITIZENS (3 per district)
    for (let i = 0; i < 3; i++) {
        const first = getRandom(citizenFirstNames);
        const last = getRandom(policeLastNames);
        const citizen = {
            id: `CIT-${district.replace(/\s+/g, '').toUpperCase()}-${5000 + i}`,
            email: `${first.toLowerCase()}.${last.toLowerCase()}.${district.replace(/\s+/g, '').toLowerCase()}.${i}@example.com`,
            fullName: `${first} ${last}`,
            password: "Citizen@123",
            district,
            role: 'citizen'
        };
        const created = await prisma.citizen.create({ data: citizen });
        allCitizens.push(created);
    }

    // 2. SEED STATIONS: Officers, FIRs, and Patrols
    for (const ps of info.ps) {
        console.log(`  - Seeding Station: ${ps} (${district})...`);
        const stationOfficers = [];

        // 2a. SEED OFFICERS (5 per station)
        for (let i = 0; i < 5; i++) {
            const first = getRandom(policeFirstNames);
            const last = getRandom(policeLastNames);
            const officer = {
                id: `POL-${district.replace(/\s+/g, '').toUpperCase()}-${ps.replace(/\s+/g, '').toUpperCase()}-${1000 + i}`,
                email: `${first.toLowerCase()}.${last.toLowerCase()}.${district.replace(/\s+/g, '').toLowerCase()}.${ps.replace(/\s+/g, '').toLowerCase()}.${i}@mahapolice.gov.in`,
                fullName: `${first} ${last}`,
                name: `${first} ${last}`,
                password: "Police@123",
                badgeNumber: `MS-${district.replace(/\s+/g, '').toUpperCase()}-${ps.replace(/\s+/g, '').toUpperCase()}-${2000 + i}`,
                stationId: `${district.substr(0, 2).toUpperCase()}-${ps.substr(0, 3).toUpperCase()}-ID`,
                district,
                policeStation: `${ps} Police Station`,
                rank: i === 0 ? "Senior Inspector" : i === 1 ? "Inspector" : ranks[Math.floor(Math.random() * 5)],
                role: 'police',
                status: "Available",
                isSeeded: true,
                rating: 4.0 + Math.random()
            };
            const created = await prisma.police.create({ data: officer });
            stationOfficers.push(created);
            allOfficers.push(created);
        }

        // 2b. SEED FIRs (3 per station)
        for (let i = 0; i < 3; i++) {
            const type = getRandom(crimeTypes);
            const officer = stationOfficers[i % stationOfficers.length];
            await prisma.fir.create({
                data: {
                    firNumber: `FIR/${new Date().getFullYear()}/${district.replace(/\s+/g, '').toUpperCase()}/${ps.replace(/\s+/g, '').toUpperCase()}-${100 + i}`,
                    type,
                    location: `${ps} Sector ${i+1}, ${district}`,
                    district,
                    policeStation: `${ps} Police Station`,
                    status: i === 0 ? 'Under Investigation' : 'Pending',
                    priority: i === 0 ? 'High' : 'Medium',
                    description: `Automated report for ${type} in the vicinity of ${ps}. Initial evidence collected by responders.`,
                    coordinatesLat: info.lat + (Math.random() - 0.5) * 0.02,
                    coordinatesLng: info.lng + (Math.random() - 0.5) * 0.02,
                    registeredByOfficerId: officer.id,
                    registeredByOfficerName: officer.fullName,
                    isSeeded: true,
                    updates: [
                        { officer: "System Initializer", time: "09:00 AM", description: "Case dossier initialized.", date: new Date().toISOString() }
                    ]
                }
            });
        }

        // 2c. SEED PATROLs (3 per station)
        for (let i = 0; i < 3; i++) {
            const officer = stationOfficers[i % stationOfficers.length];
            await prisma.patrol.create({
                data: {
                    name: `Beat ${i+1} - ${ps}`,
                    area: `${ps} Grid ${String.fromCharCode(65+i)}`,
                    district,
                    distance: `${5 + i*2} km`,
                    vehicle: `MH-${Math.floor(Math.random()*50)}-P-${1000+i}`,
                    status: "Active",
                    priority: i === 0 ? "High" : "Medium",
                    isSeeded: true,
                    officers: [
                        { name: officer.fullName, badge: officer.badgeNumber, status: "on-duty", lastCheckin: "10:00 PM" }
                    ]
                }
            });
        }
    }
  }

  // 4. INTER-STATION CASES (Broadcasts)
  const mumbaiOfficer = allOfficers.find(o => o.district === "Mumbai");
  const puneOfficer = allOfficers.find(o => o.district === "Pune");
  
  await prisma.fir.create({
      data: {
          firNumber: `NEX-STW-2026-X1`,
          type: "State-Wide Cyber Operation",
          location: "Digital Infrastructure Hub",
          district: "Mumbai",
          policeStation: "Colaba Police Station",
          status: "Active",
          priority: "Critical",
          description: "High-level intercept of cross-district financial anomalies detected in Pune and Mumbai routes.",
          isShared: true,
          sharedWith: ["Pune", "Nagpur", "Thane"],
          nexusStatus: "Cross-District Surveillance",
          registeredByOfficerId: mumbaiOfficer.id,
          registeredByOfficerName: mumbaiOfficer.fullName,
          nexusChat: [
              { sender: mumbaiOfficer.fullName, rank: "Senior Inspector", text: "Alert: Pattern detected in Pune Sector 2 matching our local case.", stationId: "Mumbai", timestamp: new Date().toISOString() }
          ]
      }
  });

  await prisma.fir.create({
    data: {
        firNumber: `NEX-STW-2026-X2`,
        type: "Inter-District Arms Trafficking",
        location: "Kalyan Bypass",
        district: "Thane",
        policeStation: "Kalyan Police Station",
        status: "Active",
        priority: "Critical",
        description: "Intelligence suggestion of cargo movement from Nashik entering Thane jurisdiction.",
        isShared: true,
        sharedWith: ["Nashik", "Mumbai"],
        nexusStatus: "Pursuit Coordination",
        registeredByOfficerId: puneOfficer.id,
        registeredByOfficerName: puneOfficer.fullName
    }
  });

  console.log("STATE-WIDE SYNC COMPLETE!");
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
