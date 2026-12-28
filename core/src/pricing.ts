import type { Seed, Service, Offer } from "./types";
import { loadRules } from "./seed";

export function findService(seed: Seed, serviceId: string): Service {
  const service = seed.services.find((s) => s.id === serviceId);
  if (!service) throw new Error(`unknown service: ${serviceId}`);
  return service;
}

/** Prices always come from the seed. A literal price in a screen is a defect. */
export function servicePrice(seed: Seed, serviceId: string): number {
  return findService(seed, serviceId).priceEgp;
}

export function serviceDuration(seed: Seed, serviceId: string): number {
  return findService(seed, serviceId).durationMinutes;
}

export function servicesOfDepartment(seed: Seed, departmentId: string): Service[] {
  return seed.services.filter((s) => s.departmentId === departmentId && s.isActive);
}

export function offerDiscountPercent(offer: Offer): number {
  const was = offer.originalPriceEgp ?? offer.priceEgp;
  if (was <= 0) return 0;
  return Math.round(((was - offer.priceEgp) * 100) / was);
}

export function consultFees() {
  return loadRules().consultFees;
}
