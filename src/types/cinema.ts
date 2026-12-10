export interface ShowtimeDTO {
  id: string;
  movie_id: string;
  studio_name: string;
  start_time: string;
  total_seats: number;
  occupied_seats_count: number;
  available_seats: number;
}

export interface MovieDTO {
  id: string;
  title: string;
  synopsis: string;
  genre: string;
  duration_mins: number;
  rating: string;
  poster_url: string;
  banner_url: string;
  ticket_price: number;
  is_now_showing: boolean;
  available_seats: number;
  total_seats: number;
  showtimes: ShowtimeDTO[];
}

export interface BookingReceiptDTO {
  booking_code: string;
  movie_title: string;
  studio_name: string;
  start_time: string;
  seats: string[];
  ticket_count: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  source: string;
  issued_at: string;
  qr_code: string;
}
