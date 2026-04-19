import { NextResponse } from 'next/server';
import prisma from "@/lib/db";

export async function POST(req) {
  try {
    const body = await req.json();
    const { email, password, fullName, phone, aadhar, district, role } = body;

    if (!email || !password || !fullName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const lowerEmail = email.toLowerCase();

    // Check if user already exists
    const existingCitizen = await prisma.citizen.findUnique({ where: { email: lowerEmail } });
    const existingPolice = await prisma.police.findUnique({ where: { email: lowerEmail } });

    if (existingCitizen || existingPolice) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    if (role === 'police') {
      // Logic for police signup if needed (usually done by admin or special route)
      // For this beta, we'll allow it if provided with necessary fields
      const { badgeNumber, stationId, rank } = body;
      const police = await prisma.police.create({
        data: {
          id: Math.random().toString(36).substr(2, 9),
          email: lowerEmail,
          password: password, // Beta uses plaintext for now as per current DB state
          fullName: fullName,
          badgeNumber: badgeNumber || `POL-${Math.floor(Math.random() * 10000)}`,
          stationId: stationId || "STATION-001",
          rank: rank || "Constable",
          district: district || "Mumbai",
          role: 'police'
        }
      });
      return NextResponse.json({ success: true, user: { email: police.email, role: 'police' } });
    } else {
      // Citizen Signup
      const citizen = await prisma.citizen.create({
        data: {
          id: Math.random().toString(36).substr(2, 9),
          email: lowerEmail,
          password: password,
          fullName: fullName,
          phone: phone,
          aadhar: aadhar,
          district: district,
          role: 'citizen'
        }
      });
      return NextResponse.json({ success: true, user: { email: citizen.email, role: 'citizen' } });
    }
  } catch (error) {
    console.error('Signup API error:', error);
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message,
      code: error.code
    }, { status: 500 });
  }
}
