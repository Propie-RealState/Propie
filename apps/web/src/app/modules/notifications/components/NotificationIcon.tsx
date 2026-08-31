import { Bell, Briefcase, Calendar, Heart, MapPin, MessageCircle, TrendingDown } from "lucide-react";

export function NotificationIcon({
  type,
  color,
  size = 19,
}: {
  type: string;
  color: string;
  size?: number;
}) {
  switch (type) {
    case "NEW_PROPERTY_NEARBY":
    case "PROPERTY_PUBLISHED":
      return <MapPin size={size} color={color} />;
    case "PROPERTY_PRICE_CHANGED":
      return <TrendingDown size={size} color={color} />;
    case "PROPERTY_FAVORITE_UPDATED":
    case "PROPERTY_UPDATED":
      return <Heart size={size} color={color} />;
    case "AGENT_APPLICATION_RECEIVED":
    case "AGENT_APPLICATION_ACCEPTED":
    case "AGENT_APPLICATION_REJECTED":
      return <Briefcase size={size} color={color} />;
    case "MESSAGE_RECEIVED":
      return <MessageCircle size={size} color={color} />;
    case "VISIT_CREATED":
    case "VISIT_CONFIRMED":
    case "VISIT_CANCELLED":
    case "VISIT_RESCHEDULED":
    case "VISIT_REMINDER":
      return <Calendar size={size} color={color} />;
    default:
      return <Bell size={size} color={color} />;
  }
}
