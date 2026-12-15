import {
  BarChart3,
  BedDouble,
  Bell,
  CalendarDays,
  Clock,
  FileText,
  Globe,
  Home,
  Image as ImageIcon,
  KeyRound,
  LayoutGrid,
  MessageSquare,
  Package,
  Settings,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  Users,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
} from "lucide-react";
import type { NavIconName } from "@/lib/config/navigation";

const ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  home: Home,
  grid: LayoutGrid,
  bed: BedDouble,
  calendar: CalendarDays,
  users: Users,
  wallet: Wallet,
  "file-text": FileText,
  clock: Clock,
  wrench: Wrench,
  sparkles: Sparkles,
  utensils: Utensils,
  wifi: Wifi,
  "message-square": MessageSquare,
  star: Star,
  package: Package,
  "shopping-cart": ShoppingCart,
  key: KeyRound,
  shield: Shield,
  "bar-chart": BarChart3,
  settings: Settings,
  sliders: SlidersHorizontal,
  image: ImageIcon,
  bell: Bell,
  user: User,
  globe: Globe,
};

export function PortalIcon({
  name,
  className = "h-5 w-5",
}: {
  name: NavIconName;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? LayoutGrid;
  return <Icon className={className} aria-hidden="true" />;
}
