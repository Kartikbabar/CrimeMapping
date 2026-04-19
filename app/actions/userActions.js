'use server';

import prisma from '@/lib/db';

export async function getUserProfile(uid) {
    try {
        let user = await prisma.citizen.findUnique({ where: { id: uid } });
        if (user) return { ...user, role: 'citizen' };

        user = await prisma.police.findUnique({ where: { id: uid } });
        if (user) return { ...user, role: 'police' };

        return null;
    } catch (error) {
        console.error('Error in getUserProfile:', error);
        return null;
    }
}

export async function createCitizenProfile(data) {
    try {
        return await prisma.citizen.create({ data });
    } catch (error) {
        console.error('Error creating citizen:', error);
        throw new Error('Failed to create citizen profile');
    }
}

export async function createPoliceProfile(data) {
    try {
        return await prisma.police.create({ data });
    } catch (error) {
        console.error('Error creating police:', error);
        throw new Error('Failed to create police profile');
    }
}

export async function getUserBySocial(uid, payload) {
    try {
        let user = await prisma.citizen.findUnique({ where: { id: uid } });
        if (!user) {
            let police = await prisma.police.findUnique({ where: { id: uid } });
            if (police) return { ...police, role: 'police' };

            // If no user exists, create a default citizen profile 
            const newCitizen = await prisma.citizen.create({
                data: {
                    id: uid,
                    email: payload.email,
                    fullName: payload.displayName || 'Citizen',
                    role: 'citizen',
                }
            });
            return { ...newCitizen, role: 'citizen' };
        }
        return { ...user, role: 'citizen' };
    } catch (error) {
        console.error('Error in getUserBySocial:', error);
        throw new Error('Failed to handle social login profile');
    }
}

export async function getPoliceByCredentials(email) {
    try {
        const police = await prisma.police.findUnique({ where: { email } });
        return police;
    } catch (error) {
        console.error('Error fetching police by credentials:', error);
        return null;
    }
}

export async function getCitizenByCredentials(email) {
    try {
        const citizen = await prisma.citizen.findUnique({ where: { email } });
        return citizen;
    } catch (error) {
        console.error('Error fetching citizen by credentials:', error);
        return null;
    }
}
