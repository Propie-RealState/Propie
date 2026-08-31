import { useEffect, useRef, useState } from "react";
import { registerApiLimits } from "@propie/registration-validation";

import type { User } from "../../../../context/AuthContext";
import { showToast } from "../../../../lib/toast";
import {
  validateLocation,
  validatePhone,
} from "../../register/validation/index";
import { updateMyProfile } from "../services/profile.service";

const profilePhoneOptions = { required: false } as const;
const profileLocationOptions = { required: false } as const;

export function useProfileEdit(
  user: User | null | undefined,
  refreshUser: () => Promise<unknown>,
) {
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [locationTouched, setLocationTouched] = useState(false);
  const [saveAttempted, setSaveAttempted] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const [dni, setDni] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [nationality, setNationality] = useState("");
  const [address, setAddress] = useState("");
  const [cuitCuil, setCuitCuil] = useState("");

  useEffect(() => {
    if (!user) return;

    setPhone(user.profile?.phone || "");
    setLocation(user.profile?.location || "");
    setBio(user.profile?.bio || "");
    setDni(user.profile?.dni || "");
    setBirthDate(user.profile?.birth_date || "");
    setNationality(user.profile?.nationality || "");
    setAddress(user.profile?.address || "");
    setCuitCuil(user.profile?.cuit_cuil || "");
  }, [user]);

  function clearFieldErrors() {
    setPhoneTouched(false);
    setLocationTouched(false);
    setSaveAttempted(false);
  }

  function resetFormFromUser() {
    if (!user) return;

    setPhone(user.profile?.phone || "");
    setLocation(user.profile?.location || "");
    setBio(user.profile?.bio || "");
    setDni(user.profile?.dni || "");
    setBirthDate(user.profile?.birth_date || "");
    setNationality(user.profile?.nationality || "");
    setAddress(user.profile?.address || "");
    setCuitCuil(user.profile?.cuit_cuil || "");
    clearFieldErrors();
  }

  function handleStartEditing() {
    resetFormFromUser();
    setIsEditing(true);
  }

  function handleCancelEdit() {
    resetFormFromUser();
    setIsEditing(false);
  }

  function handlePhoneChange(raw: string) {
    const value = raw.replace(/\D/g, "").slice(0, registerApiLimits.phone.max);
    setPhone(value);
  }

  function handleLocationChange(value: string) {
    setLocation(value);
  }

  const phoneValidation = validatePhone(phone, profilePhoneOptions);
  const locationValidation = validateLocation(location, profileLocationOptions);
  const isEditFormValid = phoneValidation.valid && locationValidation.valid;
  const showPhoneError =
    (phoneTouched || saveAttempted) && !phoneValidation.valid;
  const showLocationError =
    (locationTouched || saveAttempted) && !locationValidation.valid;
  const canSave = !isSaving && isEditFormValid;

  async function handleSaveProfile() {
    setSaveAttempted(true);

    if (!phoneValidation.valid || !locationValidation.valid) {
      if (!phoneValidation.valid) {
        phoneInputRef.current?.focus();
      } else {
        locationInputRef.current?.focus();
      }
      return;
    }

    try {
      setIsSaving(true);

      await updateMyProfile({
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim(),
      });

      await refreshUser();

      clearFieldErrors();
      setIsEditing(false);
    } catch (error) {
      console.error(error);
      showToast("Error actualizando perfil");
    } finally {
      setIsSaving(false);
    }
  }

  return {
    isSaving,
    isEditing,
    phone,
    location,
    phoneInputRef,
    locationInputRef,
    phoneValidation,
    locationValidation,
    showPhoneError,
    showLocationError,
    canSave,
    handleStartEditing,
    handleCancelEdit,
    handlePhoneChange,
    handleLocationChange,
    setPhoneTouched,
    setLocationTouched,
    handleSaveProfile,
  };
}
