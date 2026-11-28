import {
  LayoutDashboard, Sparkles, Users, ShoppingBag, Megaphone, Wallet, Boxes, Truck, Factory, Wrench,
  ListChecks, IdCard, BarChart3, Settings, Bell, Building2, Store, Briefcase, Stethoscope, Scissors,
  Utensils, Car, HardHat, GraduationCap, CalendarHeart, Route, Box, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "layout-dashboard": LayoutDashboard, sparkles: Sparkles, users: Users, "shopping-bag": ShoppingBag,
  megaphone: Megaphone, wallet: Wallet, boxes: Boxes, truck: Truck, factory: Factory, wrench: Wrench,
  "list-checks": ListChecks, "id-card": IdCard, "bar-chart-3": BarChart3, settings: Settings, bell: Bell,
  "building-2": Building2, store: Store, briefcase: Briefcase, stethoscope: Stethoscope, scissors: Scissors,
  utensils: Utensils, car: Car, "hard-hat": HardHat, "graduation-cap": GraduationCap,
  "calendar-heart": CalendarHeart, route: Route, box: Box,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] ?? Box;
  return <C className={className} aria-hidden />;
}
