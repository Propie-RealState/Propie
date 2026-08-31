import { useNavigate } from "react-router-dom";
import {
  Bell,
  Calendar,
  FileText,
  Heart,
  HelpCircle,
  Settings,
  TrendingUp,
} from "lucide-react";

import { useAppTheme } from "../../../../theme/useAppTheme";
import { SettingsMenuItem } from "./SettingsMenuItem";

type ProfileActionMenuProps = {
  pendingApplicationCount: number;
  isAdmin: boolean;
  isClient: boolean;
};

export function ProfileActionMenu({
  pendingApplicationCount,
  isAdmin,
  isClient,
}: ProfileActionMenuProps) {
  const navigate = useNavigate();
  const colors = useAppTheme();

  return (
    <div
      style={{
        background: "white",
        borderRadius: 20,
        padding: "8px",
        border: "1.5px solid #e5e5ea",
      }}
    >
      <SettingsMenuItem
        icon={<Heart size={20} color={colors.primary} />}
        label="Favoritos"
        onClick={() => navigate("/favoritos")}
      />
      <SettingsMenuItem
        icon={<Calendar size={20} color={colors.primary} />}
        label="Calendario"
        onClick={() => navigate("/visitas")}
      />
      <SettingsMenuItem
        icon={<Bell size={20} color={colors.primary} />}
        label="Notificaciones"
        onClick={() => navigate("/notificaciones")}
        trailing={
          pendingApplicationCount > 0 ? (
            <span
              style={{
                minWidth: 22,
                height: 22,
                borderRadius: 999,
                background: "#ef4444",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 800,
                padding: "0 7px",
              }}
            >
              {pendingApplicationCount}
            </span>
          ) : undefined
        }
      />
      {isAdmin && (
        <SettingsMenuItem
          icon={<TrendingUp size={20} color={colors.primary} />}
          label="Panel de administración"
          onClick={() => navigate("/admin")}
        />
      )}
      <SettingsMenuItem
        icon={<Settings size={20} color={colors.primary} />}
        label="Configuración"
        onClick={() => navigate("/configuracion")}
      />
      {!isClient && (
        <>
          <SettingsMenuItem
            icon={<HelpCircle size={20} color={colors.primary} />}
            label="Ayuda y soporte"
            onClick={() => navigate("/ayuda")}
          />
          <SettingsMenuItem
            icon={<FileText size={20} color={colors.primary} />}
            label="Términos y privacidad"
            onClick={() => navigate("/terminos")}
          />
        </>
      )}
    </div>
  );
}
