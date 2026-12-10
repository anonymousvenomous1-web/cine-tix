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
    update: { name: "Alex Mercer (Admin)", role: "ADMIN" },
    create: {
      name: "Alex Mercer (Admin)",
      email: "admin@cinetix.io",
      password: adminHash,
      role: "ADMIN",
    },
  });

  const cashier = await prisma.user.upsert({
    where: { email: "cashier@cinetix.io" },
    update: { name: "Maya Lin (Box Office)", role: "CASHIER" },
    create: {
      name: "Maya Lin (Box Office)",
      email: "cashier@cinetix.io",
      password: cashierHash,
      role: "CASHIER",
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@cinetix.io" },
    update: { name: "Jordan Vance", role: "CUSTOMER" },
    create: {
      name: "Jordan Vance",
      email: "customer@cinetix.io",
      password: customerHash,
      role: "CUSTOMER",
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
      available_seats: 180,
      total_seats: 180,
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
      available_seats: 180,
      total_seats: 180,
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
      available_seats: 180,
      total_seats: 180,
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
      available_seats: 180,
      total_seats: 180,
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
      available_seats: 0,
      total_seats: 0,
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
          occupied_seats_count: 0,
          available_seats: 60,
        },
      });
      createdShowtimes.push({ showtime, movie });
    }
  }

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
  ];

  for (const item of sampleBookings) {
    const target = createdShowtimes[item.idx % createdShowtimes.length];
    const createdAt = new Date(now);
    createdAt.setDate(createdAt.getDate() - item.daysAgo);

    const stTime = target.showtime.start_time;
    await prisma.booking.create({
      data: {
        booking_code: item.code,
        user_id: item.useCustomer ? customer.id : null,
        showtime_id: target.showtime.id,
        movie_title: target.movie.title,
        poster_url: target.movie.poster_url,
        studio: target.showtime.studio_name,
        showtime_date: stTime.toISOString().slice(0, 10),
        showtime_time: stTime.toTimeString().slice(0, 5),
        seats: item.seats,
        total_amount: Number(target.movie.ticket_price ?? 50000) * item.seats.length,
        status: "CONFIRMED",
        payment_method: item.method,
        source: item.source,
        created_at: createdAt,
      },
    });

    for (const seat of item.seats) {
      await prisma.occupied_seats.upsert({
        where: {
          showtime_id_seat_code: {
            showtime_id: target.showtime.id,
            seat_code: seat,
          },
        },
        update: {},
        create: {
          showtime_id: target.showtime.id,
          seat_code: seat,
        },
      });
    }

    await prisma.showtime.update({
      where: { id: target.showtime.id },
      data: {
        occupied_seats_count: { increment: item.seats.length },
        available_seats: { decrement: item.seats.length },
      },
    });
  }

  return {
    seeded: true,
    message:
      "Cine-Tix database initialized with users, movies, showtimes, and bookings.",
    users: [admin.email, cashier.email, customer.email],
    moviesCount: createdMovies.length,
    showtimesCount: createdShowtimes.length,
    bookingsCount: sampleBookings.length,
  };
}
