// lib/firebase.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, initializeFirestore, collection, addDoc, getDocs, getDoc, updateDoc, deleteDoc, doc, onSnapshot, query, where, orderBy, limit } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { getStorage, ref, uploadBytes, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import {
  createFIRAction, getAllFIRsAction, updateFIRAction, deleteFIRAction, getDistrictFIRsAction,
  createPatrolAction, updatePatrolAction, deletePatrolAction, getDistrictPatrolsAction,
  addPersonnelAction, updatePersonnelAction, deletePersonnelAction, getDistrictPersonnelAction,
  getSharedCasesAction, createBOLOAction, interceptBOLOAction, getActiveBOLOsAction,
  getStationsForMapAction, requestMutualAidAction,
  sendNexusMessageAction, addCaseUpdateAction,
  createComplaintAction, getDistrictComplaintsAction, getCitizenComplaintsAction, updateComplaintStatusAction,
  addOfficerAchievementAction, addDisciplinaryRecordAction, updateOfficerRatingAction,
  addPatrolIncidentAction, updatePoliceAction,
  createAnnouncementAction, getDistrictAnnouncementsAction,
  createSOSAlertAction, getActiveSOSAlertsAction, updateSOSAlertStatusAction,
  purgeDistrictDataAction, countSeededFIRsAction, countSeededPatrolsAction, countSeededPersonnelAction
} from '@/app/actions/databaseActions';
// Your Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Initialize Firebase (Singleton pattern for Next.js)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with experimental settings to prevent "Unexpected state" errors in Next.js
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  experimentalAutoDetectLongPolling: false
});

export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();
export { signInWithPopup, RecaptchaVerifier, signInWithPhoneNumber };

// Police hierarchy: only certain ranks can create/update. Assigned officers can update their case.
const POLICE_RANK_ORDER = ['Police Constable', 'Head Constable', 'Assistant Sub-Inspector', 'Sub-Inspector', 'Inspector', 'Senior Inspector', 'Assistant Commissioner', 'Deputy Commissioner'];
export function getRankLevel(rank) {
  const idx = POLICE_RANK_ORDER.findIndex(r => (rank || '').toLowerCase().includes(r.toLowerCase()));
  return idx >= 0 ? idx : -1;
}
export function canOfficerCreateFIR(rank) {
  return getRankLevel(rank) >= 4; // Inspector and above
}
export function canOfficerUpdateFIR(rank, firDoc, officerId) {
  if (getRankLevel(rank) >= 4) return true;
  const assignedId = firDoc?.assignedOfficer?.id || firDoc?.assignedOfficerId;
  return assignedId === officerId || String(assignedId) === String(officerId);
}
export function canOfficerCreatePatrol(rank) {
  return getRankLevel(rank) >= 3; // Sub-Inspector and above
}
export function canOfficerAddPersonnel(rank) {
  return getRankLevel(rank) >= 5; // Senior Inspector and above
}
export function canOfficerBroadcastNexus(rank) {
  return getRankLevel(rank) >= 4; // Inspector and above
}

// FIR Service
export const FIRService = {
  async createFIR(firData, officerData = null) {
    if (officerData && !canOfficerCreateFIR(officerData.rank)) throw new Error('Only Inspector and above can register a new FIR.');
    const data = {
      ...firData,
      registeredByOfficerId: officerData?.uid || officerData?.id,
      registeredByOfficerName: officerData?.fullName || officerData?.name
    };
    return await createFIRAction(data);
  },
  async getAllFIRs() {
    return await getAllFIRsAction();
  },
  async updateFIR(firId, firData, officerData = null, currentFirDoc = null) {
    if (officerData && currentFirDoc != null) {
      if (!canOfficerUpdateFIR(officerData.rank, currentFirDoc, officerData.uid || officerData.id)) throw new Error('Not authorized.');
    }
    return await updateFIRAction(firId, firData);
  },
  async deleteFIR(firId) {
    return await deleteFIRAction(firId);
  },
  subscribeToFIRs(callback) {
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const firs = await getAllFIRsAction(); callback(firs); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 5000);
    return () => { active = false; clearInterval(id); };
  },
  subscribeToDistrictFIRs(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const firs = await getDistrictFIRsAction(district); callback(firs); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 5000);
    return () => { active = false; clearInterval(id); };
  },
  async findSimilarMO(moTags) {
    return []; // Re-implement later if needed with exact Postgres array overlap queries
  },
  getDistrictLandmark(district) {
    const profile = MAHARASHTRA_DISTRICTS[district] || MAHARASHTRA_DISTRICTS["Mumbai"];
    return { lat: profile.lat, lng: profile.lng };
  },
  formatPhoneNumber(phone) {
    if (!phone) return null;
    // Remove all non-digits
    let cleaned = phone.replace(/\D/g, '');
    // If it starts with 0 (Indian local format), strip it
    if (cleaned.startsWith('0')) cleaned = cleaned.substring(1);
    // If it starts with 91 but has 12 digits (already has country code), use as is or strip 91 for standard 10
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      return '+' + cleaned;
    }
    // Standard 10 digit Indian number
    if (cleaned.length === 10) {
      return '+91' + cleaned;
    }
    return null; // Invalid length or format
  }
};

// Auth Service
export const AuthService = {
  auth: auth,
  register: async (email, password, userData) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  },
  login: async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  },
  logout: async () => {
    await signOut(auth);
  }
};

// Patrol Service
export const PatrolService = {
  async createPatrol(patrolData, officerData = null) {
    if (officerData && !canOfficerCreatePatrol(officerData.rank)) throw new Error('Only Sub-Inspector and above can create patrol assignments.');
    return await createPatrolAction(patrolData);
  },
  async updatePatrol(patrolId, patrolData) {
    return await updatePatrolAction(patrolId, patrolData);
  },
  async deletePatrol(patrolId) {
    return await deletePatrolAction(patrolId);
  },
  async addIncident(patrolId, incidentData) {
    return await addPatrolIncidentAction(patrolId, incidentData);
  },
  subscribeToDistrictPatrols(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const patrols = await getDistrictPatrolsAction(district); callback(patrols); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 6000);
    return () => { active = false; clearInterval(id); };
  }
};

// Personnel Service
export const PersonnelService = {
  async addPersonnel(personnelData, officerData = null) {
    if (officerData && !canOfficerAddPersonnel(officerData.rank)) throw new Error('Not authorized.');
    return await addPersonnelAction(personnelData);
  },
  async updatePersonnel(personnelId, personnelData) {
    return await updatePersonnelAction(personnelId, personnelData);
  },
  async deletePersonnel(personnelId) {
    return await deletePersonnelAction(personnelId);
  },
  async updatePersonnelWelfare(personnelId, welfareData) {
    return await updatePersonnelAction(personnelId, welfareData);
  },
  async addAchievement(personnelId, achievement) {
    return await addOfficerAchievementAction(personnelId, achievement);
  },
  async addDisciplinaryRecord(personnelId, record) {
    return await addDisciplinaryRecordAction(personnelId, record);
  },
  async updateRating(personnelId, rating) {
    return await updateOfficerRatingAction(personnelId, rating);
  },
  async updateProfile(id, data) {
    return await updatePoliceAction(id, data);
  },
  subscribeToDistrictPersonnel(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const personnel = await getDistrictPersonnelAction(district); callback(personnel); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 30000);
    return () => { active = false; clearInterval(id); };
  }
};

// Collaboration Service (Inter-Station Cases)
export const CollaborationService = {
  subscribeToSharedCases(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const cases = await getSharedCasesAction(district); callback(cases); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 4000);
    return () => { active = false; clearInterval(id); };
  },
  async addCollaborator(firId, district) {
    const fir = await getFIRByIdAction(firId);
    if (!fir.sharedWith.includes(district)) {
      const updatedShared = [...(fir.sharedWith || []), district];
      return await updateFIRAction(firId, { sharedWith: updatedShared, isShared: true });
    }
    return fir;
  },
  async updateNexusStatus(firId, status) {
    return await updateFIRAction(firId, { nexusStatus: status });
  },
  async broadcastCase(firId, severity, officerData) {
    return await updateFIRAction(firId, { isShared: true, broadcastSeverity: severity, broadcastAt: new Date() });
  },
  async requestAsset(firId, asset) {
    return await updateFIRAction(firId, { nexusStatus: `Requesting ${asset}` });
  },
  async uploadEvidence(firId, evidence) {
    const fir = await getFIRByIdAction(firId);
    const updatedVault = [...(fir.evidenceVault || []), evidence];
    return await updateFIRAction(firId, { evidenceVault: updatedVault });
  },
  async sendNexusMessage(firId, message) {
    return await sendNexusMessageAction(firId, message);
  },
  async addCaseUpdate(firId, update) {
    return await addCaseUpdateAction(firId, update);
  },
  async requestSpecialist(firId, specialist) {
    return await updateFIRAction(firId, { nexusStatus: `Specialist Required: ${specialist}` });
  },
  subscribeToCaseUpdates(caseId, callback) {
    return () => { };
  }
};

// BOLO (Be On the Look Out) Service
export const BOLOService = {
  async createBOLO(boloData) {
    return await createBOLOAction(boloData);
  },
  async interceptBOLO(boloId, stationId, officerName) {
    return await interceptBOLOAction(boloId, stationId, officerName);
  },
  subscribeToActiveBOLOs(callback) {
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const bolos = await getActiveBOLOsAction(); callback(bolos); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 10000);
    return () => { active = false; clearInterval(id); };
  }
};

// Connectivity & Readiness Service
export const ConnectivityService = {
  subscribeToNeighboringStations(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try {
        const stations = await getStationsForMapAction(district);
        const formatted = stations.map(s => ({
          name: s.policeStation || s.stationId || 'Unknown',
          district: s.district,
          forceStrength: 70 + Math.floor(Math.random() * 25),
          fleetReadiness: 60 + Math.floor(Math.random() * 35),
          status: Math.random() > 0.2 ? 'Active' : 'Standby'
        }));
        // filter unique
        const unique = formatted.filter((v, i, a) => a.findIndex(v2 => (v2.name === v.name)) === i);
        callback(unique);
      } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 30000);
    return () => { active = false; clearInterval(id); };
  },

  async requestMutualAid(targetStation, caseId, requesterStation) {
    return await requestMutualAidAction({ targetStation, caseId, requesterStation, status: 'pending' });
  }
};

// Data Seeding Service - exported for map jurisdiction view
export const MAHARASHTRA_DISTRICTS = {
  "Mumbai": { 
    ps: ["Colaba", "Marine Drive", "Fort", "Malabar Hill", "Bandra", "Dadar", "Juhu", "Worli", "Byculla", "Mahim"], 
    lat: 18.9667, lng: 72.8333, 
    psCoords: { 
      "Colaba": { lat: 18.9152, lng: 72.8258 }, 
      "Marine Drive": { lat: 18.9431, lng: 72.8236 },
      "Fort": { lat: 18.9358, lng: 72.8361 },
      "Malabar Hill": { lat: 18.9566, lng: 72.8021 },
      "Bandra": { lat: 19.0601, lng: 72.8340 }, 
      "Juhu": { lat: 19.1082, lng: 72.8271 }, 
      "Dadar": { lat: 19.0305, lng: 72.8447 },
      "Worli": { lat: 19.0068, lng: 72.8194 },
      "Byculla": { lat: 18.9723, lng: 72.8315 },
      "Mahim": { lat: 19.0378, lng: 72.8427 }
    } 
  },
  "Pune": { 
    ps: ["Shivajinagar", "Hinjewadi", "Kothrud", "Hadapsar", "Viman Nagar", "Koregaon Park"], 
    lat: 18.5204, lng: 73.8566, 
    psCoords: { 
      "Shivajinagar": { lat: 18.5300, lng: 73.8500 }, 
      "Hinjewadi": { lat: 18.5913, lng: 73.7389 }, 
      "Kothrud": { lat: 18.5074, lng: 73.8077 }, 
      "Hadapsar": { lat: 18.5089, lng: 73.9259 },
      "Viman Nagar": { lat: 18.5679, lng: 73.9143 },
      "Koregaon Park": { lat: 18.5362, lng: 73.8940 }
    } 
  },
  "Thane": { 
    ps: ["Naupada", "Wagle Estate", "Kalyan", "Majiwada", "Ghodbunder"], 
    lat: 19.2183, lng: 72.9781, 
    psCoords: { 
      "Naupada": { lat: 19.1900, lng: 72.9700 }, 
      "Wagle Estate": { lat: 19.1989, lng: 72.9525 }, 
      "Kalyan": { lat: 19.2437, lng: 73.1350 }, 
      "Majiwada": { lat: 19.2200, lng: 72.9800 }
    } 
  },
  "Nagpur": { ps: ["Sadar", "Sitabuldi", "Dhantoli", "Nandanvan"], lat: 21.1458, lng: 79.0882, psCoords: { "Sadar": { lat: 21.1594, lng: 79.0784 }, "Sitabuldi": { lat: 21.1444, lng: 79.0831 }, "Dhantoli": { lat: 21.1300, lng: 79.0800 }, "Nandanvan": { lat: 21.1400, lng: 79.1200 } } },
  "Nashik": { ps: ["Panchavati", "Sarkarwada", "Ambad", "Indira Nagar"], lat: 19.9975, lng: 73.7898, psCoords: { "Panchavati": { lat: 20.0100, lng: 73.7900 }, "Sarkarwada": { lat: 19.9980, lng: 73.7800 }, "Ambad": { lat: 19.9500, lng: 73.7300 }, "Indira Nagar": { lat: 19.9800, lng: 73.8000 } } },
  "Aurangabad": { ps: ["Kranti Chowk", "Waluj", "City Chowk", "Cidco"], lat: 19.8762, lng: 75.3433, psCoords: { "Kranti Chowk": { lat: 19.8700, lng: 75.3200 }, "Waluj": { lat: 19.8500, lng: 75.2200 }, "City Chowk": { lat: 19.8800, lng: 75.3300 }, "Cidco": { lat: 19.8900, lng: 75.3600 } } },
  "Solapur": { ps: ["Sadabazar", "Vijapur Naka", "Fauzdar Chawadi"], lat: 17.6599, lng: 75.9064, psCoords: { "Sadabazar": { lat: 17.6800, lng: 75.9100 }, "Vijapur Naka": { lat: 17.6500, lng: 75.9000 } } },
  "Amravati": { ps: ["City Kotwali", "Gadge Nagar", "Frezerpura"], lat: 20.9320, lng: 77.7523, psCoords: { "City Kotwali": { lat: 20.9300, lng: 77.7500 } } },
  "Kolhapur": { ps: ["Shahupuri", "Rajaram Puri", "Juna Rajwada"], lat: 16.7050, lng: 74.2433, psCoords: { "Shahupuri": { lat: 16.7000, lng: 74.2400 } } },
  "Akola": { ps: ["City Kotwali", "Civil Lines", "Ramtek Pura"], lat: 20.7002, lng: 77.0082, psCoords: { "City Kotwali": { lat: 20.7000, lng: 77.0100 } } },
  "Jalgaon": { ps: ["City PS", "Shani Peth", "Ramanand Nagar"], lat: 21.0077, lng: 75.5626, psCoords: { "City PS": { lat: 21.0100, lng: 75.5600 } } },
  "Ahmednagar": { ps: ["Kotwali", "Tofkhana", "Camp PS"], lat: 19.0948, lng: 74.7480, psCoords: { "Kotwali": { lat: 19.0900, lng: 74.7500 } } },
  "Latur": { ps: ["Gandhi Chowk", "Shivaji Nagar", "MIDC Latur"], lat: 18.4088, lng: 76.5604, psCoords: { "Gandhi Chowk": { lat: 18.4100, lng: 76.5600 } } },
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
  "Osmanabad": { ps: ["Osmanabad City", "Tuljapur", "Umarga"], lat: 18.1861, lng: 76.0419 },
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

export const DataSeedingService = {
  // IMPROVED: Check for specific seeded email instead of just empty collection
  async ensureBaselineOfficers() {
    try {
      const testEmail = "officer1.mumbai@police.gov.in";
      const existing = await getPoliceByEmailAction(testEmail);

      if (!existing) {
        console.log("Seeding baseline officers for initial login...");
        const priorityDistricts = ["Mumbai", "Pune", "Thane", "Nagpur", "Nashik"];
        for (const dist of priorityDistricts) {
          const profile = MAHARASHTRA_DISTRICTS[dist];
          if (!profile) continue;
          const ps = profile.ps[0];
          const officerData = {
            id: `POL-BASE-${dist.substr(0, 3).toUpperCase()}`,
            name: `Officer 1 (${ps} PS)`,
            fullName: `Officer 1 of ${ps} PS`,
            rank: "Senior Inspector",
            badgeNumber: `MS-BADGE-${dist.substr(0, 3).toUpperCase()}-101`,
            status: "Available",
            district: dist,
            policeStation: ps,
            stationId: `${dist.substr(0, 2).toUpperCase()}-${ps.substr(0, 3).toUpperCase()}-ID`,
            email: `officer1.${dist.toLowerCase().replace(/\s+/g, '')}@police.gov.in`,
            password: "Police@123",
            role: 'police',
            isSeeded: true,
            specialization: ["Law Enforcement"],
            performance: { rating: 5.0, efficiency: 100 },
            createdAt: new Date().toISOString()
          };
          await addPersonnelAction(officerData);
        }
        return true;
      }
      return false;
    } catch (e) {
      console.error("Baseline seeding failed", e);
      return false;
    }
  },

  async seedInitialData(district) {
    try {
      const profile = MAHARASHTRA_DISTRICTS[district] || MAHARASHTRA_DISTRICTS["Mumbai"];

      // 1. SEED FIRs (12 Per District) - PRISMA SYNC
      const seededCount = await countSeededFIRsAction(district);
      if (seededCount === 0) {
        const severities = ["High", "Medium", "Low", "Critical"];

        for (let i = 1; i <= 12; i++) {
          const types = ["Armed Robbery", "Cyber Fraud", "Public Assault", "Night Burglary", "Vehicle Theft", "Narcotics Possession", "Illegal Gambling", "White Collar Crime"];
          const type = types[Math.floor(Math.random() * types.length)];
          const ps = profile.ps[i % profile.ps.length];
          
          let lat, lng;
          if (profile.psCoords && profile.psCoords[ps]) {
            lat = profile.psCoords[ps].lat;
            lng = profile.psCoords[ps].lng;
          } else {
            lat = profile.lat + (0.002 * (i % 3 - 1)); 
            lng = profile.lng + (0.002 * (Math.floor(i / 3) - 1));
          }

          await createFIRAction({
            firNumber: `FIR/${new Date().getFullYear()}/${district.substr(0, 3).toUpperCase()}-${1000 + i}`,
            type,
            location: `${ps} Sector ${i}`,
            district: district,
            policeStation: `${ps} PS`,
            status: i <= 3 ? 'Under Investigation' : i <= 6 ? 'Pending' : 'Resolved',
            priority: severities[Math.floor(Math.random() * severities.length)],
            description: `Official log for ${type} reported at ${ps}. Regional surveillance and evidence collection in progress.`,
            coordinatesLat: lat,
            coordinatesLng: lng,
            victimName: ["Rajesh Kumar", "Amit Singh", "Priya Sharma", "Sunita Patil"][Math.floor(Math.random() * 4)],
            accusedName: ["Unknown", "Sameer Khan", "Vikram Rathore", "Sanjay Deshmukh"][Math.floor(Math.random() * 4)],
            incidentDate: new Date(Date.now() - Math.random() * 86400000 * 7),
            isSeeded: true,
            updates: [
              { id: 1, officer: "Duty Officer", time: "09:00 AM", description: "First responders dispatched.", date: new Date().toISOString() },
              { id: 2, officer: "Investigating Officer", time: "11:30 AM", description: "Scene of crime processed.", date: new Date().toISOString() }
            ]
          });
        }
      }

      // 2. SEED PATROLS - PRISMA SYNC
      const seededPatrolsCount = await countSeededPatrolsAction(district);
      if (seededPatrolsCount === 0) {
        const patrolUnits = ["Alpha", "Bravo", "Charlie", "Delta", "Echo"];
        for(let i=0; i<3; i++) {
          const ps = profile.ps[i % profile.ps.length];
          const unit = patrolUnits[i];
          await createPatrolAction({
            name: `${district} ${unit} - ${ps} Patrol`,
            area: `${ps} Jurisdiction`,
            district: district,
            distance: (15 + Math.random() * 20).toFixed(1) + " km",
            vehicle: `MH-${Math.floor(Math.random() * 50)}-P-${Math.floor(1000 + Math.random() * 9000).toString()}`,
            status: "Active",
            priority: i === 0 ? "High" : "Medium",
            isSeeded: true,
            officers: [
              { name: `Inspector ${unit}`, badge: "POL-" + (200 + i), status: "on-duty", lastCheckin: "10:15 PM" }
            ],
            checkpoints: [
              { id: 1, name: ps + " Junction", scheduled: "10:00 PM", actual: "10:05 PM", status: "Completed" },
              { id: 2, name: ps + " High Street", scheduled: "11:30 PM", status: "Pending" }
            ]
          });
        }
      }

      // 3. SEED PERSONNEL - PRISMA SYNC
      const seededPersonnelCount = await countSeededPersonnelAction(district);
      if (seededPersonnelCount < 10) {
        const ranks = ["CP", "DCP", "ACP", "Sr. Inspector", "Inspector", "Sub-Inspector", "ASI", "Head Constable", "Constable"];
        const names = ["Rajesh Deshmukh", "Sanjay Pawar", "Amit Kulkarni", "Vikram Shinde", "Anil More", "Sunil Patil", "Arun Gaware", "Nitin Jadhav", "Vijay Shinde"];

        for (let i = 0; i < 9; i++) {
          const rank = ranks[i];
          const name = names[i];
          const ps = profile.ps[i % profile.ps.length];
          const officerId = `${district.substr(0, 3).toUpperCase()}-${ps.substr(0, 3).toUpperCase()}-${1000 + i}`;

          await addPersonnelAction({
            id: `POL-REF-${officerId}`,
            name,
            fullName: name,
            rank,
            badgeNumber: `MS-BADGE-${officerId}`,
            status: "Available",
            district,
            policeStation: ps,
            stationId: `${district.substr(0, 2).toUpperCase()}-${ps.substr(0, 3).toUpperCase()}-ID`,
            email: `${name.toLowerCase().replace(/\s+/g, '.')}@mahapolice.gov.in`,
            password: "Police@123",
            role: 'police',
            isSeeded: true,
            specialization: ["Field Operations"],
            performance: { rating: 4.5, efficiency: 90 }
          });
        }
      }

      // Ensure global nexus data is always available
      await this.seedNexusData(district);

      return true;
    } catch (error) {
      console.error("Critical Seeding Error:", error);
      throw error;
    }
  },

  async seedNexusData(userDistrict) {
    const nexusCases = [
      {
        firNumber: "FIR-NEX-CYBER-88",
        type: "State-Wide Crypto Heist",
        location: "Digital Infrastructure",
        district: "Mumbai",
        status: "Active",
        priority: "Critical",
        isShared: true,
        nexusStatus: "Technical Surveillance",
        sharedWith: ["Thane", "Pune", "Navi Mumbai", userDistrict],
        description: "Sophisticated crypto-drainer targeting high-net-worth individuals across the state.",
        updates: [
          { officer: "Cyber Cell Lead", time: "10:00 AM", description: "IP traces leading to a shell server." },
          { officer: "Mumbai IT Squad", time: "12:30 PM", description: "Funds temporarily frozen." }
        ],
        evidenceVault: [
          { label: "IP-LOG-01", type: "Document", uploadedBy: "Inspector Sawant", district: "Thane" }
        ],
        nexusChat: [
          { sender: "ACP Kulkarni", rank: "ACP", text: "All stations, confirm link status.", stationId: "HQ", timestamp: new Date().toISOString() }
        ]
      },
      {
        firNumber: "FIR-NEX-ARMS-12",
        type: "Illegal Arms Trafficking",
        location: "Industrial Corridor",
        district: "Thane",
        status: "Pursuit",
        priority: "Critical",
        isShared: true,
        nexusStatus: "Interception Phase",
        sharedWith: ["Mumbai", "Nashik", userDistrict],
        description: "Heavy weaponry shipment reported moving via industrial transport.",
        updates: [{ officer: "SOG Lead", time: "02:15 PM", description: "Target vehicle spotted." }],
        nexusChat: [{ sender: "SI Shinde", rank: "SI", text: "Moving to intercept.", stationId: "North Sector", timestamp: new Date().toISOString() }]
      }
    ];

    for (const c of nexusCases) {
      const q = query(collection(db, "firs"), where("firNumber", "==", c.firNumber));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, "firs"), {
          ...c,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } else {
        const docRef = snap.docs[0].ref;
        const data = snap.docs[0].data();
        if (!data.sharedWith?.includes(userDistrict)) {
          await updateDoc(docRef, {
            sharedWith: [...(data.sharedWith || []), userDistrict]
          });
        }
      }
    }
    await this.seedBOLOData();
    return true;
  },

  async seedBOLOData() {
    const bolos = [
      { type: 'Stolen Vehicle', details: 'MH-12-BK-5555 White Swift. Last seen NH-4.', district: 'Pune' },
      { type: 'Missing Person', details: 'Rohan Mehta, 14, last seen near Gateway.', district: 'Mumbai' },
      { type: 'Wanted Suspect', details: 'High-Value Target "Kali", armed and dangerous.', district: 'Thane' }
    ];
    const q = query(collection(db, "bolos"));
    const snap = await getDocs(q);
    if (snap.empty) {
      for (const b of bolos) {
        await addDoc(collection(db, "bolos"), { ...b, status: 'Active', createdAt: new Date().toISOString() });
      }
    }
  },

  async purgeDistrictData(district) {
    return await purgeDistrictDataAction(district);
  }
};

// Complaint Service
export const ComplaintService = {
  async createComplaint(complaintData) {
    return await createComplaintAction({
      ...complaintData,
      status: 'Pending'
    });
  },

  subscribeToMyComplaints(uid, callback) {
    if (!uid) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const complaints = await getCitizenComplaintsAction(uid); callback(complaints); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 5000);
    return () => { active = false; clearInterval(id); };
  },

  subscribeToLocalCrime(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const firs = await getDistrictFIRsAction(district); callback(firs); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 10000);
    return () => { active = false; clearInterval(id); };
  },

  subscribeToDistrictComplaints(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const complaints = await getDistrictComplaintsAction(district); callback(complaints); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 5000);
    return () => { active = false; clearInterval(id); };
  },

  async updateComplaintStatus(complaintId, status, extraData = {}) {
    return await updateComplaintStatusAction(complaintId, status, extraData);
  },

  async convertComplaintToFIR(complaintId, firData, officerData = null) {
    const data = {
      ...firData,
      sourceComplaintId: complaintId,
      registeredByOfficerId: officerData?.uid || officerData?.id,
      registeredByOfficerName: officerData?.fullName || officerData?.name
    };
    const fir = await createFIRAction(data);
    await this.updateComplaintStatus(complaintId, 'ConvertedToFIR', { linkedFirId: fir.id });
    return fir;
  }
};

// Hub Service
export const HubService = {
  async addIntelligence(intelData) {
    try {
      const docRef = await addDoc(collection(db, "intelligence"), {
        ...intelData,
        createdAt: new Date().toISOString()
      });
      return { id: docRef.id, ...intelData };
    } catch (error) {
      console.error("Error adding intel:", error);
      throw error;
    }
  },

  subscribeToAlerts(callback) {
    const q = query(
      collection(db, "firs"),
      where("severity", "==", "High")
    );
    return onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const sorted = data.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      callback(sorted);
    }, (error) => {
      console.error("Alerts Subscription Error:", error);
    });
  },

  subscribeToIntelligence(callback) {
    const q = query(collection(db, "intelligence"));
    return onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const sorted = data.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      callback(sorted);
    }, (error) => {
      console.error("Intelligence Subscription Error:", error);
    });
  },

  // Method to seed initial intelligence if empty
  seedingInProgress: false,
  async seedIntelligence() {
    if (this.seedingInProgress) return;
    this.seedingInProgress = true;
    try {
      const q = query(collection(db, "intelligence"));
      const snap = await getDocs(q);
      if (snap.empty) {
        const seeds = [
          { subject: 'Inter-District Theft Ring', from: 'Pune Central', details: 'Suspects moving towards Mumbai via Expressway. Vehicle MH-12-AZ-9999 spotted.', time: '10:30 AM', type: 'Intel' },
          { subject: 'Festival Crowd Support', from: 'Nashik HQ', details: 'Requesting 2 additional platoons for crowd management near Trimbakeshwar.', time: '09:15 AM', type: 'Request' },
          { subject: 'Cyber Fraud Alert', from: 'Cyber Cell', details: 'New phishing campaign targeting senior citizens reported in Dadar area.', time: '08:45 AM', type: 'Alert' }
        ];
        for (const s of seeds) await addDoc(collection(db, "intelligence"), { ...s, createdAt: new Date().toISOString() });
      }
    } finally {
      this.seedingInProgress = false;
    }
  }
};
// File Upload Service
export const FileService = {
  async uploadFile(file, path, onProgress) {
    if (!file) return null;
    return new Promise(async (resolve, reject) => {
      try {
        // Safe characters for storage
        const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
        const storageRef = ref(storage, `${path}/${Date.now()}_${safeName}`);
        
        if(onProgress) onProgress(25); // Indicate start
        
        // Use uploadBytes instead of uploadBytesResumable to prevent CORS/hanging issues perfectly
        const snapshot = await uploadBytes(storageRef, file);
        
        if(onProgress) onProgress(80); // Indicate uploaded, fetching URL
        
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        if(onProgress) onProgress(100); // Complete
        
        resolve({
          url: downloadURL,
          name: file.name,
          type: file.type,
          size: file.size,
          uploadedAt: new Date().toISOString()
        });
      } catch (error) {
        console.error("Firebase Storage Upload failed:", error);
        reject(error);
      }
    });
  }
};

// Evidence Chain of Custody Service
export const EvidenceLogService = {
  async logAccess(evidenceId, firId, officerData, action = 'viewed') {
    try {
      await addDoc(collection(db, "evidence_logs"), {
        evidenceId,
        firId,
        officerId: officerData.badgeNumber || officerData.id,
        officerName: officerData.fullName || officerData.name,
        district: officerData.district,
        action,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Logging failed:", error);
    }
  },

  subscribeToLogs(evidenceId, callback) {
    if (!evidenceId) {
      console.warn("Evidence Logs Subscription: No evidenceId provided.");
      callback([]);
      return () => { };
    }
    try {
      const q = query(
        collection(db, "evidence_logs"),
        where("evidenceId", "==", evidenceId),
        orderBy("timestamp", "desc")
      );
      return onSnapshot(q, (snap) => {
        callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (error) => {
        console.error("Evidence Logs Subscription Error:", error);
        callback([]);
      });
    } catch (error) {
      console.error("Evidence Logs Query Error:", error);
      callback([]);
      return () => { };
    }
  }
};

// Community Area Alerts Service (Consolidated into Complaints)
export const CommunityAlertService = {
  async reportConcern(concernData) {
    return await ComplaintService.createComplaint({
      ...concernData,
      category: 'Area Concern',
      title: concernData.type
    });
  },

  subscribeToDistrictReports(district, callback) {
    return ComplaintService.subscribeToDistrictComplaints(district, (data) => {
      callback(data.filter(c => c.category === 'Area Concern'));
    });
  }
};

// Lost & Found (location-based for citizens)
export const LostFoundService = {
  async createLostFound(itemData) {
    try {
      const docRef = await addDoc(collection(db, "lost_found"), {
        ...itemData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      return { id: docRef.id, ...itemData };
    } catch (error) {
      console.error("Error creating lost/found:", error);
      throw error;
    }
  },
  subscribeToDistrictLostFound(district, callback) {
    if (!district) {
      console.warn("Lost/Found Subscription: No district provided.");
      callback([]);
      return () => { };
    }
    try {
      const q = query(
        collection(db, "lost_found"),
        where("district", "==", district)
      );
      return onSnapshot(q, (snap) => {
        const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      }, (error) => {
        console.error("Lost/Found Subscription Error:", error);
        callback([]);
      });
    } catch (error) {
      console.error("Lost/Found Query Error:", error);
      callback([]);
      return () => { };
    }
  }
};

// Public announcements by district
export const AnnouncementService = {
  async createAnnouncement(data) {
    return await createAnnouncementAction(data);
  },

  subscribeToDistrictAnnouncements(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const items = await getDistrictAnnouncementsAction(district); callback(items); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 10000);
    return () => { active = false; clearInterval(id); };
  }
};

// SOS Emergency Service
export const SOSService = {
  async broadcastSOS(data) {
    return await createSOSAlertAction({
      ...data,
      status: 'Active'
    });
  },

  subscribeToDistrictSOS(district, callback) {
    if (!district) { callback([]); return () => { }; }
    let active = true;
    const fetch = async () => {
      if (!active) return;
      try { const alerts = await getActiveSOSAlertsAction(district); callback(alerts); } catch (e) { }
    };
    fetch();
    const id = setInterval(fetch, 3000); // High frequency polling for SOS
    return () => { active = false; clearInterval(id); };
  },

  async resolveSOS(id) {
    return await updateSOSAlertStatusAction(id, 'Resolved');
  }
};
