import { AuthHeroHeader } from "../../../components/AuthHeroHeader";
import { RegisterProgress } from "./RegisterProgress";

type Props = {
  logoSize?: number;
  onBack?: () => void;
};

/** Registration wizard hero: app chrome + register step progress. */
export function RegisterAuthHeroHeader({ logoSize, onBack }: Props) {
  return (
    <AuthHeroHeader
      logoSize={logoSize}
      onBack={onBack}
      progress={<RegisterProgress />}
    />
  );
}
