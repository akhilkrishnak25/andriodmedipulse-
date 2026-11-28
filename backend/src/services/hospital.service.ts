import prisma from '../config/prisma';
import { sanitizeDoctorPhotoUrl } from './doctor.service';

export const parseHospitalFacilities = (facilitiesRaw: any): string[] => {
  if (!facilitiesRaw) return [];
  if (Array.isArray(facilitiesRaw)) {
    return facilitiesRaw.map((f) => String(f).trim()).filter(Boolean);
  }
  if (typeof facilitiesRaw === 'string') {
    const trimmed = facilitiesRaw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((f) => String(f).trim()).filter(Boolean);
        }
      } catch {
        // Fall through to comma-separated splitting
      }
    }
    return trimmed
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
  }
  return [];
};

export interface HospitalFilters {
  search?: string;
  city?: string;
  department?: string;
  isEmergencyAvailable?: boolean;
  minRating?: number;
  sortBy?: 'rating_desc' | 'name_asc' | 'doctors_desc';
}

export class HospitalService {
  static async getAllHospitals(filters: HospitalFilters = {}) {
    const { search, city, department, isEmergencyAvailable, minRating, sortBy = 'rating_desc' } = filters;

    const whereClause: any = {
      status: 'ACTIVE',
    };

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        {
          departments: {
            some: {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { slug: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
              ],
            },
          },
        },
        {
          doctors: {
            some: {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { specialization: { contains: search, mode: 'insensitive' } },
                { qualification: { contains: search, mode: 'insensitive' } },
              ],
              status: 'ACTIVE',
              isActive: true,
            },
          },
        },
      ];
    }

    if (city) {
      whereClause.city = { contains: city, mode: 'insensitive' };
    }

    if (isEmergencyAvailable !== undefined) {
      whereClause.isEmergencyAvailable = isEmergencyAvailable;
    }

    if (minRating) {
      whereClause.rating = { gte: minRating };
    }

    if (department) {
      whereClause.departments = {
        some: {
          OR: [
            { slug: { equals: department, mode: 'insensitive' } },
            { name: { contains: department, mode: 'insensitive' } },
          ],
        },
      };
    }

    let orderBy: any = [{ priority: 'asc' }, { rating: 'desc' }, { name: 'asc' }];
    if (sortBy === 'name_asc') orderBy = [{ priority: 'asc' }, { name: 'asc' }];
    if (sortBy === 'rating_desc') orderBy = [{ priority: 'asc' }, { rating: 'desc' }, { name: 'asc' }];

    const hospitals = await prisma.hospital.findMany({
      where: whereClause,
      include: {
        departments: {
          where: {
            doctors: {
              some: {
                isActive: true,
                status: 'ACTIVE',
              },
            },
          },
          select: { id: true, name: true, slug: true, icon: true, priority: true },
          orderBy: [{ priority: 'asc' }, { name: 'asc' }],
        },
        doctors: {
          where: { isActive: true, status: 'ACTIVE' },
          select: { id: true, name: true, specialization: true, consultationFee: true },
        },
        hospitalAdmins: {
          include: {
            user: { select: { avatarUrl: true } },
          },
        },
        platformFeeConfig: true,
      },
      orderBy,
    });

    return hospitals.map((h) => {
      const adminCustomAvatar = h.hospitalAdmins?.find(
        (ha: any) => ha.user?.avatarUrl && ha.user.avatarUrl.startsWith('/uploads/')
      )?.user?.avatarUrl;

      const effectiveImageUrl = (h.imageUrl && !h.imageUrl.includes('unsplash.com'))
        ? h.imageUrl
        : (adminCustomAvatar || h.imageUrl);

      const effectiveLogoUrl = (h.logoUrl && !h.logoUrl.includes('unsplash.com'))
        ? h.logoUrl
        : (adminCustomAvatar || h.logoUrl);

      return {
        id: h.id,
        name: h.name,
        slug: h.slug,
        code: h.code,
        logoUrl: effectiveLogoUrl,
        imageUrl: effectiveImageUrl,
        address: h.address,
        city: h.city,
        state: h.state,
        pincode: h.pincode,
        phone: h.phone,
        emergencyContact: h.emergencyContact,
        openingHours: h.openingHours,
        about: h.about,
        facilities: parseHospitalFacilities(h.facilities),
        rating: h.rating,
        isEmergencyAvailable: h.isEmergencyAvailable,
        doctorCount: h.doctors.length,
        departments: h.departments,
        minConsultationFee: h.doctors.length > 0
          ? Math.min(...h.doctors.map((d) => d.consultationFee))
          : 400,
      };
    });
  }

  static async getHospitalByIdOrSlug(idOrSlug: string, allDepartments: boolean = false) {
    const hospital = await prisma.hospital.findFirst({
      where: {
        status: 'ACTIVE',
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        departments: {
          where: allDepartments
            ? undefined
            : {
                doctors: {
                  some: {
                    isActive: true,
                    status: 'ACTIVE',
                  },
                },
              },
          select: { id: true, name: true, slug: true, code: true, description: true, icon: true, priority: true },
          orderBy: [{ priority: 'asc' }, { name: 'asc' }],
        },
        doctors: {
          where: { isActive: true, status: 'ACTIVE' },
          include: {
            department: {
              select: { id: true, name: true, slug: true },
            },
            reviews: {
              take: 5,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
        hospitalAdmins: {
          include: {
            user: { select: { avatarUrl: true } },
          },
        },
        platformFeeConfig: true,
      },
    });

    if (!hospital) return null;

    const adminCustomAvatar = hospital.hospitalAdmins?.find(
      (ha: any) => ha.user?.avatarUrl && ha.user.avatarUrl.startsWith('/uploads/')
    )?.user?.avatarUrl;

    const effectiveImageUrl = (hospital.imageUrl && !hospital.imageUrl.includes('unsplash.com'))
      ? hospital.imageUrl
      : (adminCustomAvatar || hospital.imageUrl);

    const effectiveLogoUrl = (hospital.logoUrl && !hospital.logoUrl.includes('unsplash.com'))
      ? hospital.logoUrl
      : (adminCustomAvatar || hospital.logoUrl);

    return {
      ...hospital,
      imageUrl: effectiveImageUrl,
      logoUrl: effectiveLogoUrl,
      doctors: hospital.doctors.map((d: any) => ({
        ...d,
        photoUrl: sanitizeDoctorPhotoUrl(d.photoUrl),
      })),
      facilities: parseHospitalFacilities(hospital.facilities),
      doctorCount: hospital.doctors.length,
    };
  }

  static async getHospitalDoctors(hospitalId: string, filters: {
    department?: string;
    specialization?: string;
    maxFee?: number;
    search?: string;
  } = {}) {
    const { department, specialization, maxFee, search } = filters;

    // Verify hospital is active
    const hospital = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: { status: true },
    });
    if (!hospital || hospital.status !== 'ACTIVE') {
      return [];
    }

    const whereClause: any = {
      hospitalId,
      isActive: true,
      status: 'ACTIVE',
    };

    if (department) {
      whereClause.department = {
        OR: [
          { id: department },
          { slug: { equals: department, mode: 'insensitive' } },
          { name: { contains: department, mode: 'insensitive' } },
        ],
      };
    }

    if (specialization) {
      whereClause.specialization = { contains: specialization, mode: 'insensitive' };
    }

    if (maxFee) {
      whereClause.consultationFee = { lte: maxFee };
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { specialization: { contains: search, mode: 'insensitive' } },
        { qualification: { contains: search, mode: 'insensitive' } },
        { department: { name: { contains: search, mode: 'insensitive' } } },
        { department: { slug: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const docs = await prisma.doctor.findMany({
      where: whereClause,
      include: {
        department: {
          select: { id: true, name: true, slug: true },
        },
        reviews: {
          take: 3,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { experienceYears: 'desc' },
    });

    return docs.map((doc: any) => ({
      ...doc,
      photoUrl: sanitizeDoctorPhotoUrl(doc.photoUrl),
    }));
  }

  static async getPopularDepartments(hospitalId?: string) {
    // Only return clinical departments that have at least one active doctor assigned
    const where: any = {
      hospital: {
        status: 'ACTIVE',
      },
      doctors: {
        some: {
          isActive: true,
          status: 'ACTIVE',
          ...(hospitalId ? { hospitalId } : {}),
        },
      },
    };

    if (hospitalId) {
      where.hospitalId = hospitalId;
    }

    const departments = await prisma.department.findMany({
      where,
      distinct: ['slug'],
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        description: true,
        icon: true,
        imageUrl: true,
        priority: true,
      },
      orderBy: [
        { priority: 'asc' },
        { name: 'asc' },
      ],
    });

    // Attach active doctor count and filter out any with 0 active doctors
    const deptsWithCounts = await Promise.all(
      departments.map(async (d) => {
        const count = await prisma.doctor.count({
          where: {
            department: { slug: d.slug },
            isActive: true,
            status: 'ACTIVE',
            hospital: {
              status: 'ACTIVE',
              ...(hospitalId ? { id: hospitalId } : {}),
            },
          },
        });
        return {
          ...d,
          doctorCount: count,
        };
      })
    );

    const activeDepartments = deptsWithCounts.filter((d) => d.doctorCount > 0);

    // If any department record has an image in another hospital row with the same slug, use that imageUrl
    const missingSlugs = activeDepartments.filter((d) => !d.imageUrl).map((d) => d.slug);
    if (missingSlugs.length > 0) {
      const recordsWithImages = await prisma.department.findMany({
        where: {
          slug: { in: missingSlugs },
          imageUrl: { not: null },
        },
        select: {
          slug: true,
          imageUrl: true,
        },
      });
      const imgMap = new Map<string, string>();
      for (const rec of recordsWithImages) {
        if (rec.imageUrl) imgMap.set(rec.slug, rec.imageUrl);
      }
      for (const dept of activeDepartments) {
        if (!dept.imageUrl && imgMap.has(dept.slug)) {
          dept.imageUrl = imgMap.get(dept.slug) || null;
        }
      }
    }

    return activeDepartments;
  }
}
