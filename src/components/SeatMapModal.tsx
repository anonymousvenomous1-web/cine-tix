"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  QrCode,
  Ticket,
  X,
} from "lucide-react";
import type { BookingReceiptDTO, MovieDTO, ShowtimeDTO } from "@/types/cinema";
import { formatIDR } from "@/lib/format";

interface SeatMapModalProps {
  movie: MovieDTO | null;
  onClose: () => void;
  onBooked: () => void;
}

const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function SeatMapModal({ movie, onClose, onBooked }: SeatMapModalProps) {
  const [selectedShowtime, setSelectedShowtime] = useState<ShowtimeDTO | null>(
    null
  );
  const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"QRIS" | "CASH">("QRIS");
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<BookingReceiptDTO | null>(null);

  useEffect(() => {
    if (!movie) return;
    setSelectedShowtime(movie.showtimes[0] ?? null);
    setSelectedSeats([]);
    setReceipt(null);
    setErrorMsg(null);
  }, [movie]);

  useEffect(() => {
    if (!selectedShowtime) {
      setOccupiedSeats([]);
      return;
    }

    let active = true;
    const fetchSeats = async () => {
      setLoadingSeats(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/seats?showtimeId=${selectedShowtime.id}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Could not load live seat map.");
        }
        const data = await res.json();
        if (active) {
          setOccupiedSeats(data.occupied_seats ?? []);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load seats."
          );
        }
      } finally {
        if (active) setLoadingSeats(false);
      }
    };

    fetchSeats();
    return () => {
      active = false;
    };
  }, [selectedShowtime]);

  if (!movie) return null;

  const toggleSeat = (code: string) => {
    if (occupiedSeats.includes(code) || receipt) return;
    setSelectedSeats((prev) =>
      prev.includes(code) ? prev.filter((s) => s !== code) : [...prev, code]
    );
  };

  const handleConfirmBooking = async () => {
    if (!selectedShowtime || selectedSeats.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const totalAmount = Number(
        (movie.ticket_price * selectedSeats.length).toFixed(2)
      );
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showtime_id: selectedShowtime.id,
          seats: selectedSeats,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          source: "WEB",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Booking failed.");
      }

      setReceipt(data.receipt);
      setOccupiedSeats((prev) => [...prev, ...selectedSeats]);
      setSelectedSeats([]);
      onBooked();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to process booking."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-white/10 bg-[#14141A] shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5 bg-[#0B0B0F]/60">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E50914]">
              <Ticket className="h-3.5 w-3.5" />
              Live PostgreSQL Seat Inspector
            </div>
            <h3 className="mt-1 text-xl font-bold text-white">{movie.title}</h3>
            <p className="text-xs text-[#A3A3A3] mt-0.5">
              {movie.genre} • {movie.duration_mins} mins • {formatIDR(movie.ticket_price)} / seat
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#A3A3A3] hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close seat map"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Showtime Selector */}
          {movie.showtimes.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0B0B0F] p-6 text-center text-sm text-[#A3A3A3]">
              No showtimes scheduled for this title yet.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] mb-2.5">
                  Select Showtime
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {movie.showtimes.map((st) => {
                    const active = selectedShowtime?.id === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedShowtime(st);
                          setSelectedSeats([]);
                          setReceipt(null);
                        }}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          active
                            ? "border-[#E50914] bg-[#E50914]/15 shadow-[0_0_20px_rgba(229,9,20,0.2)]"
                            : "border-white/10 bg-[#0B0B0F]/70 hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#E50914]" />
                            {formatTime(st.start_time)}
                          </span>
                          <span className="text-[11px] font-medium text-emerald-400">
                            {st.available_seats} left
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#A3A3A3] flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {st.studio_name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cinema Screen & Seat Grid */}
              {!receipt ? (
                <div className="rounded-xl border border-white/10 bg-[#0B0B0F] p-5">
                  <div className="mx-auto mb-6 max-w-md text-center">
                    <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#E50914] to-transparent shadow-[0_0_18px_rgba(229,9,20,0.7)]" />
                    <span className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-[0.28em] text-[#A3A3A3]">
                      IMAX Screen
                    </span>
                  </div>

                  {loadingSeats ? (
                    <div className="flex items-center justify-center py-12 text-sm text-[#A3A3A3] gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#E50914]" />
                      Syncing live seats from PostgreSQL...
                    </div>
                  ) : (
                    <div className="space-y-2 overflow-x-auto">
                      {ROWS.map((row) => (
                        <div
                          key={row}
                          className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-[380px]"
                        >
                          <span className="w-5 text-xs font-mono font-semibold text-[#A3A3A3]">
                            {row}
                          </span>
                          {COLS.map((col) => {
                            const code = `${row}${col}`;
                            const isOccupied = occupiedSeats.includes(code);
                            const isSelected = selectedSeats.includes(code);
                            return (
                              <button
                                key={code}
                                type="button"
                                disabled={isOccupied}
                                onClick={() => toggleSeat(code)}
                                title={
                                  isOccupied
                                    ? `${code} — Occupied`
                                    : `${code} — Available`
                                }
                                className={`h-7 w-7 sm:h-8 sm:w-8 rounded-md text-[10px] font-mono font-semibold transition-all ${
                                  isOccupied
                                    ? "bg-white/10 text-white/25 cursor-not-allowed line-through"
                                    : isSelected
                                      ? "bg-[#E50914] text-white shadow-[0_0_12px_rgba(229,9,20,0.65)] scale-105"
                                      : "bg-[#1C1C24] text-[#A3A3A3] border border-white/10 hover:border-[#E50914]/60 hover:text-white"
                                }`}
                              >
                                {col}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Legend */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-[#A3A3A3]">
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-[#1C1C24] border border-white/15" />
                      Available
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-[#E50914]" />
                      Selected
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-white/10" />
                      Occupied (PAID)
                    </span>
                  </div>
                </div>
              ) : (
                /* Receipt View */
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                    <div>
                      <h4 className="text-base font-bold text-white">
                        Booking Confirmed — {receipt.booking_code}
                      </h4>
                      <p className="text-xs text-[#A3A3A3]">
                        Synced to PostgreSQL • Ready for Android & WPF scanner
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-[#0B0B0F] p-3.5 text-xs">
                    <div>
                      <span className="text-[#A3A3A3] block">Seats</span>
                      <span className="font-mono font-bold text-white">
                        {receipt.seats.join(", ")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A3A3A3] block">Total Paid</span>
                      <span className="font-bold text-white">
                        {formatIDR(receipt.total_amount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A3A3A3] block">Method</span>
                      <span className="font-semibold text-white">
                        {receipt.payment_method}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A3A3A3] block">Source</span>
                      <span className="font-semibold text-white">
                        {receipt.source}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 font-mono text-xs text-[#A3A3A3] break-all">
                    <QrCode className="h-4 w-4 text-[#E50914] shrink-0" />
                    <span>{receipt.qr_code}</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="rounded-lg border border-[#E50914]/40 bg-[#E50914]/10 px-4 py-2.5 text-xs text-red-300">
                  {errorMsg}
                </p>
              )}

              {/* Footer Action Bar */}
              {!receipt && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#A3A3A3]">Payment:</span>
                    {(["QRIS", "CASH"] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          paymentMethod === method
                            ? "bg-white text-[#0B0B0F]"
                            : "bg-white/5 text-[#A3A3A3] hover:text-white"
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <span className="block text-[11px] text-[#A3A3A3]">
                        {selectedSeats.length} seat(s) selected
                      </span>
                      <span className="text-base font-extrabold text-white">
                        {formatIDR(selectedSeats.length * movie.ticket_price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={selectedSeats.length === 0 || submitting}
                      onClick={handleConfirmBooking}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#E50914] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Test Live Booking
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
