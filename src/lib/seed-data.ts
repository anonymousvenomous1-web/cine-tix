import { Role } from "@prisma/client";
import { prisma } from "./prisma";
import { hashPassword } from "./auth";

export async function runSeed() {
  const [adminHash, cashierHash, customerHash] = await Promise.all([
    hashPassword("admin123"),
    hashPassword("cashier123"),
    hashPassword("customer123"),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: "admin@cinetix.io" },
    update: { name: "Alex Mercer (Admin)", role: Role.ADMIN },
    create: {
      name: "Alex Mercer (Admin)",
      email: "admin@cinetix.io",
      password_hash: adminHash,
      role: Role.ADMIN,
    },
  });

  const cashier = await prisma.user.upsert({
    where: { email: "cashier@cinetix.io" },
    update: { name: "Maya Lin (Box Office)", role: Role.CASHIER },
    create: {
      name: "Maya Lin (Box Office)",
      email: "cashier@cinetix.io",
      password_hash: cashierHash,
      role: Role.CASHIER,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@cinetix.io" },
    update: { name: "Jordan Vance", role: Role.CUSTOMER },
    create: {
      name: "Jordan Vance",
      email: "customer@cinetix.io",
      password_hash: customerHash,
      role: Role.CUSTOMER,
    },
  });

  const existingMovies = await prisma.movie.count();
  if (existingMovies > 0) {
    return {
      seeded: false,
      message: "Database already initialized with movies and showtimes.",
      users: [admin.email, cashier.email, customer.email],
    };
  }

  const moviesData = [
    {
      title: "DUNE: ORBITAL",
      synopsis:
        "When an uncharted orbital monolith awakens above Arrakis Prime, a rogue navigator must unite rival houses before the spice corridor collapses.",
      genre: "Sci-Fi / IMAX",
      duration_mins: 158,
      rating: "PG-13",
      poster_url: "/posters/dune-orbital.svg",
      banner_url: "/banners/dune-orbital-banner.svg",
      ticket_price: 75000,
      is_now_showing: true,
    },
    {
      title: "NOCTURNE IN TOKYO",
      synopsis:
        "A rain-soaked sound engineer uncovers a coded frequency hidden inside Shibuya's underground jazz clubs, pulling him into a 48-hour syndicate chase.",
      genre: "Neo-Noir / Thriller",
      duration_mins: 124,
      rating: "R",
      poster_url: "/posters/nocturne-tokyo.svg",
      banner_url: "/banners/nocturne-tokyo-banner.svg",
      ticket_price: 55000,
      is_now_showing: true,
    },
    {
      title: "VELOCITY ZERO",
      synopsis:
        "Two rival endurance drivers are forced onto the same hyper-rail convoy across the Alps when an autonomous freight network is hijacked.",
      genre: "Action / Dolby Atmos",
      duration_mins: 136,
      rating: "PG-13",
      poster_url: "/posters/velocity-zero.svg",
      banner_url: "/banners/velocity-zero-banner.svg",
      ticket_price: 60000,
      is_now_showing: true,
    },
    {
      title: "THE GLASS ORCHESTRA",
      synopsis:
        "Inside a subterranean conservatory in Vienna, a prodigy cellist discovers a lost score that predicts the city's blackouts note for note.",
      genre: "Mystery / Drama",
      duration_mins: 118,
      rating: "PG",
      poster_url: "/posters/glass-orchestra.svg",
      banner_url: "/banners/glass-orchestra-banner.svg",
      ticket_price: 50000,
      is_now_showing: true,
    },
    {
      title: "SOLARIS ECLIPSE",
      synopsis:
        "A deep-space salvage crew intercepts a silent research station orbiting a dying binary star—only to find their own logs recorded 20 years ahead.",
      genre: "Sci-Fi / Mystery",
      duration_mins: 142,
      rating: "PG-13",
      poster_url: "/posters/solaris-eclipse.svg",
      banner_url: "/banners/solaris-eclipse-banner.svg",
      ticket_price: 65000,
      is_now_showing: false,
    },
  ];

  const createdMovies = [];
  for (const m of moviesData) {
    createdMovies.push(await prisma.movie.create({ data: m }));
  }

  const now = new Date();
  const todayBase = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const studios = [
    "Studio 1 - IMAX Laser",
    "Studio 2 - Dolby Atmos",
    "Studio 3 - Premiere Suite",
  ];
  const hours = [13, 16, 19, 21];

  const createdShowtimes = [];
  for (let i = 0; i < 4; i++) {
    const movie = createdMovies[i];
    for (let hIdx = 0; hIdx < 3; hIdx++) {
      const startTime = new Date(todayBase);
      startTime.setHours(hours[(i + hIdx) % hours.length], hIdx === 1 ? 30 : 0);
      if (startTime < now) {
        startTime.setDate(startTime.getDate() + 1);
      }
      const showtime = await prisma.showtime.create({
        data: {
          movie_id: movie.id,
          studio_name: studios[(i + hIdx) % studios.length],
          start_time: startTime,
          total_seats: 60,
        },
      });
      createdShowtimes.push({ showtime, movie });
    }
  }

  // Seed 7 days of realistic bookings for analytics & live seat occupancy
  const sampleBookings = [
    {
      idx: 0,
      seats: ["C4", "C5", "C6"],
      method: "QRIS",
      source: "ANDROID",
      daysAgo: 0,
      code: "CTX-84920",
      useCustomer: true,
    },
    {
      idx: 0,
      seats: ["D4", "D5"],
      method: "CASH",
      source: "POS_WPF",
      daysAgo: 0,
      code: "CTX-84921",
      useCustomer: false,
    },
    {
      idx: 3,
      seats: ["B3", "B4"],
      method: "QRIS",
      source: "ANDROID",
      daysAgo: 1,
      code: "CTX-84105",
      useCustomer: true,
    },
    {
      idx: 6,
      seats: ["E5", "E6", "E7", "E8"],
      method: "CASH",
      source: "POS_WPF",
      daysAgo: 2,
      code: "CTX-83912",
      useCustomer: false,
    },
    {
      idx: 9,
      seats: ["A1", "A2"],
      method: "QRIS",
      source: "WEB",
      daysAgo: 3,
      code: "CTX-83401",
      useCustomer: true,
    },
    {
      idx: 1,
      seats: ["C7", "C8"],
      method: "CASH",
      source: "POS_WPF",
      daysAgo: 4,
      code: "CTX-82890",
      useCustomer: false,
    },
    {
      idx: 4,
      seats: ["F4", "F5", "F6"],
      method: "QRIS",
      source: "ANDROID",
      daysAgo: 5,
      code: "CTX-82114",
      useCustomer: true,
    },
    {
      idx: 7,
      seats: ["D2", "D3"],
      method: "CASH",
      source: "POS_WPF",
      daysAgo: 6,
      code: "CTX-81772",
      useCustomer: false,
    },
  ];

  for (const item of sampleBookings) {
    const target = createdShowtimes[item.idx % createdShowtimes.length];
    const createdAt = new Date(now);
    createdAt.setDate(createdAt.getDate() - item.daysAgo);

    await prisma.booking.create({
      data: {
        booking_code: item.code,
        user_id: item.useCustomer ? customer.id : null,
        cashier_id: item.source === "POS_WPF" ? cashier.id : null,
        showtime_id: target.showtime.id,
        seats: item.seats,
        total_amount: target.movie.ticket_price * item.seats.length,
        payment_method: item.method,
        payment_status: "PAID",
        source: item.source,
        qr_code: `CINETIX|${item.code}|${target.showtime.id}|${item.seats.join(",")}`,
        created_at: createdAt,
      },
    });
  }

  return {
    seeded: true,
    message: "Cine-Tix database initialized with users, movies, showtimes, and bookings.",
    users: [admin.email, cashier.email, customer.email],
    moviesCount: createdMovies.length,
    showtimesCount: createdShowtimes.length,
    bookingsCount: sampleBookings.length,
  };
}
