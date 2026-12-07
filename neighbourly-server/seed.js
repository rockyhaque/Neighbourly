const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { query, initDb, pool } = require("./db");

const seedDatabase = async () => {
  await initDb();

  console.log("Seeding database...");

  // 1. Seed Demo Users
  const usersToSeed = [
    {
      id: "user-admin-1",
      name: "Admin User",
      email: "admin@neighbourly.bd",
      password: "Admin@2025",
      photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop",
      role: "admin",
      status: "Verified",
      timestamp: Date.now() - 90 * 24 * 60 * 60 * 1000,
    },
    {
      id: "user-worker-1",
      name: "Rahim Uddin",
      email: "worker@neighbourly.bd",
      password: "Worker@2025",
      photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
      role: "worker",
      status: "Verified",
      timestamp: Date.now() - 60 * 24 * 60 * 60 * 1000,
    },
    {
      id: "user-resident-1",
      name: "Sadia Rahman",
      email: "resident@neighbourly.bd",
      password: "Resident@2025",
      photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
      role: "resident",
      status: "Verified",
      timestamp: Date.now() - 30 * 24 * 60 * 60 * 1000,
    },
  ];

  for (const u of usersToSeed) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await query(
      `
      INSERT INTO users (id, name, email, password_hash, photo, role, status, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        name = EXCLUDED.name,
        photo = EXCLUDED.photo,
        role = EXCLUDED.role,
        status = EXCLUDED.status,
        timestamp = EXCLUDED.timestamp
    `,
      [
        u.id,
        u.name,
        u.email,
        passwordHash,
        u.photo,
        u.role,
        u.status,
        u.timestamp,
      ]
    );
  }
  console.log("Demo users seeded successfully.");

  // 2. Seed Services
  const servicesToSeed = [
    {
      id: "service-elec-1",
      service_title: "Certified Home Electrical Installation & Repair",
      category: "Electrical",
      phone: "+8801712345678",
      address: "House 42, Road 11, Banani, Dhaka",
      sex: "Male",
      about_me:
        "Over 8 years of professional electrical maintenance experience in residential and commercial buildings. Specializing in circuit repairs, wiring, lighting fixtures, and circuit breaker replacements with 100% safety standards.",
      experience: "8 Years",
      additional_notes: "Emergency callout available. Carries standard replacement parts.",
      skills: "Circuit breaker diagnostics, rewiring, LED installations, short-circuit troubleshooting",
      shift: "Full-Time",
      availability_status: "Available",
      start_time: "09:00",
      end_time: "18:00",
      rate: 500,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
    {
      id: "service-plumb-1",
      service_title: "Master Plumbing & Leak Detection Specialist",
      category: "Plumbing",
      phone: "+8801812345679",
      address: "Sector 4, Uttara, Dhaka",
      sex: "Male",
      about_me:
        "Specialist in residential pipe fitting, water line repair, bathroom fixtures, and drainage clearance. Rapid response for active water leaks and water heater installations.",
      experience: "6 Years",
      additional_notes: "Tools and sealing materials included in standard visit.",
      skills: "Pipe soldering, PEX installation, sanitary fitting, pump installation",
      shift: "Morning",
      availability_status: "Available",
      start_time: "08:00",
      end_time: "14:00",
      rate: 550,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
    {
      id: "service-housekeep-1",
      service_title: "Deep House Cleaning & Sanitization Service",
      category: "Housekeeping",
      phone: "+8801912345680",
      address: "Block D, Bashundhara R/A, Dhaka",
      sex: "Male",
      about_me:
        "Comprehensive deep cleaning, carpet cleaning, window scrubbing, and chemical-safe eco-friendly sanitization for homes, apartments, and offices.",
      experience: "5 Years",
      additional_notes: "Uses certified eco-friendly disinfectants.",
      skills: "Deep cleaning, floor polishing, steam cleaning, sofa shampooing",
      shift: "Full-Time",
      availability_status: "Available",
      start_time: "10:00",
      end_time: "19:00",
      rate: 450,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
    {
      id: "service-garden-1",
      service_title: "Rooftop & Yard Landscape Gardening",
      category: "Gardening",
      phone: "+8801712345681",
      address: "Dhanmondi 27, Dhaka",
      sex: "Male",
      about_me:
        "Passionate urban gardener providing lawn mowing, plant pruning, organic fertilization, pest control, and customized rooftop garden design.",
      experience: "4 Years",
      additional_notes: "Can supply organic fertilizer and seasonal plants upon request.",
      skills: "Horticulture, soil balancing, automated drip irrigation, plant propagation",
      shift: "Morning",
      availability_status: "Available",
      start_time: "07:00",
      end_time: "12:00",
      rate: 400,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
    {
      id: "service-paint-1",
      service_title: "Interior & Exterior Wall Painting Specialist",
      category: "Painting",
      phone: "+8801812345682",
      address: "Gulshan 2, Dhaka",
      sex: "Male",
      about_me:
        "High quality precision painting, texture coating, wallpaper fixing, water damp proofing, and primer finishing with spotless clean-up afterwards.",
      experience: "7 Years",
      additional_notes: "Sample shades and color consultation included.",
      skills: "Emulsion painting, weather-proof coating, putty finish, decorative patterns",
      shift: "Full-Time",
      availability_status: "Available",
      start_time: "09:00",
      end_time: "17:00",
      rate: 500,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
    {
      id: "service-carpent-1",
      service_title: "Furniture Repair & Custom Carpentry",
      category: "Carpentry",
      phone: "+8801912345683",
      address: "Mirpur DOHS, Dhaka",
      sex: "Male",
      about_me:
        "Skilled craftsman for wooden furniture repair, door lock installation, hinge fixes, wardrobe assembly, and custom shelf building.",
      experience: "9 Years",
      additional_notes: "Brings precision wood-cutting and assembly equipment.",
      skills: "Woodworking, cabinet making, hardware fittings, polishing",
      shift: "Afternoon",
      availability_status: "Available",
      start_time: "13:00",
      end_time: "20:00",
      rate: 600,
      worker: {
        name: "Rahim Uddin",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        email: "worker@neighbourly.bd",
        role: "worker",
        status: "Verified",
        since: Date.now() - 60 * 24 * 60 * 60 * 1000,
      },
    },
  ];

  for (const s of servicesToSeed) {
    await query(
      `
      INSERT INTO services (
        id, service_title, category, phone, address, sex, about_me,
        experience, additional_notes, skills, shift, availability_status,
        start_time, end_time, rate, worker
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      ON CONFLICT (id) DO UPDATE SET
        service_title = EXCLUDED.service_title,
        category = EXCLUDED.category,
        phone = EXCLUDED.phone,
        address = EXCLUDED.address,
        sex = EXCLUDED.sex,
        about_me = EXCLUDED.about_me,
        experience = EXCLUDED.experience,
        additional_notes = EXCLUDED.additional_notes,
        skills = EXCLUDED.skills,
        shift = EXCLUDED.shift,
        availability_status = EXCLUDED.availability_status,
        start_time = EXCLUDED.start_time,
        end_time = EXCLUDED.end_time,
        rate = EXCLUDED.rate,
        worker = EXCLUDED.worker
    `,
      [
        s.id,
        s.service_title,
        s.category,
        s.phone,
        s.address,
        s.sex,
        s.about_me,
        s.experience,
        s.additional_notes,
        s.skills,
        s.shift,
        s.availability_status,
        s.start_time,
        s.end_time,
        s.rate,
        JSON.stringify(s.worker),
      ]
    );
  }
  console.log("Services seeded successfully.");

  // 3. Seed Sample Bookings
  const bookingsToSeed = [
    {
      id: "booking-sample-1",
      resident: {
        name: "Sadia Rahman",
        email: "resident@neighbourly.bd",
        phone: "+8801700112233",
        address: "Apartment 5B, Road 7, Banani, Dhaka",
        photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
      },
      service: {
        _id: "service-elec-1",
        id: "service-elec-1",
        service_title: "Certified Home Electrical Installation & Repair",
        category: "Electrical",
        phone: "+8801712345678",
        address: "House 42, Road 11, Banani, Dhaka",
        rate: 500,
        worker: {
          name: "Rahim Uddin",
          email: "worker@neighbourly.bd",
          image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        },
      },
      booking_date: new Date(),
      status: true,
    },
    {
      id: "booking-sample-2",
      resident: {
        name: "Sadia Rahman",
        email: "resident@neighbourly.bd",
        phone: "+8801700112233",
        address: "Apartment 5B, Road 7, Banani, Dhaka",
        photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
      },
      service: {
        _id: "service-plumb-1",
        id: "service-plumb-1",
        service_title: "Master Plumbing & Leak Detection Specialist",
        category: "Plumbing",
        phone: "+8801812345679",
        address: "Sector 4, Uttara, Dhaka",
        rate: 550,
        worker: {
          name: "Rahim Uddin",
          email: "worker@neighbourly.bd",
          image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
        },
      },
      booking_date: new Date(),
      status: true,
    },
  ];

  for (const b of bookingsToSeed) {
    await query(
      `
      INSERT INTO bookings (id, resident, service, booking_date, status)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (id) DO UPDATE SET
        resident = EXCLUDED.resident,
        service = EXCLUDED.service,
        booking_date = EXCLUDED.booking_date,
        status = EXCLUDED.status
    `,
      [
        b.id,
        JSON.stringify(b.resident),
        JSON.stringify(b.service),
        b.booking_date,
        b.status,
      ]
    );
  }
  console.log("Bookings seeded successfully.");
};

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log("Database seeded successfully!");
      return pool.end();
    })
    .catch((err) => {
      console.error("Error seeding database:", err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };

