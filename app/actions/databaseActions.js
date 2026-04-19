'use server';
import prisma from '@/lib/db';

// FIR Actions
export async function createFIRAction(firData) {
    try {
        return await prisma.fir.create({ data: firData });
    } catch (err) {
        console.error("error createFIRAction", err);
        const errorMessage = err.message || 'Unknown database error';
        throw new Error(`Create FIR failed: ${errorMessage}`);
    }
}

export async function getAllFIRsAction() {
    return await prisma.fir.findMany({ orderBy: { createdAt: 'desc' } });
}

export async function updateFIRAction(firId, data) {
    const { id, ...updateData } = data;
    return await prisma.fir.update({ where: { id: firId }, data: updateData });
}

export async function getFIRByIdAction(firId) {
    return await prisma.fir.findUnique({ where: { id: firId } });
}

export async function deleteFIRAction(firId) {
    return await prisma.fir.delete({ where: { id: firId } });
}

export async function getDistrictFIRsAction(district) {
    return await prisma.fir.findMany({
        where: { district },
        orderBy: { createdAt: 'desc' }
    });
}

// Inter-Station Actions
export async function getSharedCasesAction(district) {
    return await prisma.fir.findMany({
        where: {
            isShared: true,
            OR: [
                { district: district },
                { sharedWith: { has: district } }
            ]
        },
        orderBy: { updatedAt: 'desc' }
    });
}

export async function sendNexusMessageAction(firId, message) {
    try {
        const fir = await prisma.fir.findUnique({ where: { id: firId } });
        const updatedChat = [...(fir.nexusChat || []), message];
        return await prisma.fir.update({
            where: { id: firId },
            data: { nexusChat: updatedChat }
        });
    } catch (err) {
        console.error("sendNexusMessageAction error", err);
        throw err;
    }
}

export async function addCaseUpdateAction(firId, update) {
    try {
        const fir = await prisma.fir.findUnique({ where: { id: firId } });
        const updatedTimeline = [...(fir.updates || []), update];
        return await prisma.fir.update({
            where: { id: firId },
            data: { updates: updatedTimeline }
        });
    } catch (err) {
        console.error("addCaseUpdateAction error", err);
        throw err;
    }
}

// BOLO Actions
export async function createBOLOAction(boloPayload) {
    const { status, interceptedBy, officer, interceptedAt, id, ...rest } = boloPayload;
    return await prisma.bolo.create({
        data: {
            status: status || 'Active',
            interceptedBy,
            officer,
            interceptedAt,
            boloData: rest
        }
    });
}

export async function interceptBOLOAction(boloId, stationId, officerName) {
    return await prisma.bolo.update({
        where: { id: boloId },
        data: { status: 'Intercepted', interceptedBy: stationId, officer: officerName, interceptedAt: new Date() }
    });
}

export async function getActiveBOLOsAction() {
    const bolos = await prisma.bolo.findMany({ where: { status: 'Active' }, orderBy: { createdAt: 'desc' } });
    return bolos.map(b => ({
        id: b.id,
        status: b.status,
        interceptedBy: b.interceptedBy,
        officer: b.officer,
        interceptedAt: b.interceptedAt,
        createdAt: b.createdAt,
        ...(b.boloData || {})
    }));
}

// Patrol Actions
export async function createPatrolAction(patrolData) {
    return await prisma.patrol.create({ data: patrolData });
}

export async function updatePatrolAction(patrolId, patrolData) {
    return await prisma.patrol.update({ where: { id: patrolId }, data: patrolData });
}

export async function deletePatrolAction(patrolId) {
    return await prisma.patrol.delete({ where: { id: patrolId } });
}

export async function getDistrictPatrolsAction(district) {
    return await prisma.patrol.findMany({
        where: { district },
        orderBy: { createdAt: 'desc' }
    });
}

// Personnel Actions
export async function addPersonnelAction(personnelData) {
    return await prisma.police.create({ data: personnelData });
}

export async function updatePersonnelAction(personnelId, personnelData) {
    return await prisma.police.update({ where: { id: personnelId }, data: personnelData });
}

export async function deletePersonnelAction(personnelId) {
    return await prisma.police.delete({ where: { id: personnelId } });
}

export async function getDistrictPersonnelAction(district) {
    return await prisma.police.findMany({
        where: { district, role: 'police' },
        orderBy: { updatedAt: 'desc' }
    });
}

// Connectivity Actions
export async function getStationsForMapAction() {
    // Return some sample stations
    return await prisma.police.findMany({ take: 20 });
}

export async function requestMutualAidAction(data) {
    return await prisma.mutualAidRequest.create({ data });
}

// Seeding Actions
export async function getPoliceByEmailAction(email) {
    return await prisma.police.findUnique({ where: { email } });
}

export async function countSeededFIRsAction(district) {
    return await prisma.fir.count({ where: { district, isSeeded: true } });
}

export async function countSeededPatrolsAction(district) {
    return await prisma.patrol.count({ where: { district, isSeeded: true } });
}

export async function countSeededPersonnelAction(district) {
    return await prisma.police.count({ where: { district, isSeeded: true } });
}

export async function purgeDistrictDataAction(district) {
    try {
        // Delete related entities from Prisma/SQL database
        await prisma.fir.deleteMany({ where: { district } });
        await prisma.patrol.deleteMany({ where: { district } });
        await prisma.police.deleteMany({ where: { district, isSeeded: true } });
        return { success: true };
    } catch (err) {
        console.error("purgeDistrictDataAction error", err);
        throw err;
    }
}

// Complaint Actions
export async function createComplaintAction(complaintData) {
    return await prisma.complaint.create({ data: complaintData });
}

export async function getDistrictComplaintsAction(district) {
    return await prisma.complaint.findMany({
        where: { district },
        orderBy: { createdAt: 'desc' }
    });
}

export async function getCitizenComplaintsAction(citizenId) {
    return await prisma.complaint.findMany({
        where: { citizenId },
        orderBy: { createdAt: 'desc' }
    });
}

export async function updateComplaintStatusAction(complaintId, status, extraData = {}) {
    return await prisma.complaint.update({
        where: { id: complaintId },
        data: { status, ...extraData }
    });
}

// Announcement Actions
export async function createAnnouncementAction(data) {
    return await prisma.announcement.create({ data });
}

export async function getDistrictAnnouncementsAction(district) {
    return await prisma.announcement.findMany({
        where: { district },
        orderBy: { createdAt: 'desc' }
    });
}

// SOS Actions
export async function createSOSAlertAction(data) {
    return await prisma.sosAlert.create({ data });
}

export async function getActiveSOSAlertsAction(district) {
    return await prisma.sosAlert.findMany({
        where: { district, status: 'Active' },
        orderBy: { createdAt: 'desc' }
    });
}

export async function updateSOSAlertStatusAction(id, status) {
    return await prisma.sosAlert.update({
        where: { id },
        data: { status }
    });
}

// Advanced Personnel Actions
export async function addOfficerAchievementAction(officerId, achievement) {
    const officer = await prisma.police.findUnique({ where: { id: officerId } });
    return await prisma.police.update({
        where: { id: officerId },
        data: { pastAchievements: [...(officer.pastAchievements || []), achievement] }
    });
}

export async function addDisciplinaryRecordAction(officerId, record) {
    const officer = await prisma.police.findUnique({ where: { id: officerId } });
    return await prisma.police.update({
        where: { id: officerId },
        data: { disciplinaryRecord: [...(officer.disciplinaryRecord || []), record] }
    });
}

export async function updateOfficerRatingAction(officerId, rating) {
    return await prisma.police.update({
        where: { id: officerId },
        data: { rating: parseFloat(rating) }
    });
}

// Extended Patrol Actions
export async function addPatrolIncidentAction(patrolId, incident) {
    const patrol = await prisma.patrol.findUnique({ where: { id: patrolId } });
    const updatedIncidents = [...(patrol.incidents || []), incident];
    return await prisma.patrol.update({
        where: { id: patrolId },
        data: { incidents: updatedIncidents }
    });
}

export async function updatePoliceAction(id, data) {
    return await prisma.police.update({
        where: { id },
        data
    });
}
