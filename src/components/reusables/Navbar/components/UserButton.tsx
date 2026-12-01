"use client";
import { AccountSvg, LogoutSvg } from "@/assets/icons";
import Avatar from "@/components/reusables/Avatar";
import { useUser } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSignOut from "@/hooks/useSignOut";

export default function UserButton() {
  const { user, isSignedIn } = useUser();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const router = useRouter();
  const { handleSignOut } = useSignOut();

  useEffect(() => {
    const handleClick = (e: any) => {
      const target = e.target as HTMLElement;

      if (
        !target.classList.contains("options-container") &&
        !target.closest(".options-container") &&
        !target.classList.contains("pfp")
      ) {
        setOptionsOpen(false);
      }
    };
    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  const handleClick = () => {
    router.push("/profile");
  };

  if (!isSignedIn) return null;

  return (
    <div className='pfp-container'>
      <Avatar
        onClick={() => setOptionsOpen(!optionsOpen)}
        className='pfp'
        src={user?.imageUrl}
        alt='profile picture'
      />

      <div className={`options-container ${optionsOpen ? "open" : ""}`}>
        <button onClick={handleClick}>
          <AccountSvg />
          <span>Profile</span>
        </button>
        <button className='logout-nav' onClick={handleSignOut}>
          <LogoutSvg />
          <span>logout</span>
        </button>
      </div>
    </div>
  );
}
