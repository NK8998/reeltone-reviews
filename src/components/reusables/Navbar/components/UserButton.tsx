"use client";
import { AccountSvg, LogoutSvg } from "@/assets/icons";
import Avatar from "@/components/reusables/Avatar";
import { useUser } from "@/context/AuthContext";
import { ArrowLeftRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSignOut from "@/hooks/useSignOut";

export default function UserButton() {
  const { user, isSignedIn } = useUser();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const router = useRouter();
  const { handleSignOut } = useSignOut();

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.target instanceof Element && !event.target.closest(".pfp-container")) {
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
      <button type="button" className="pfp-trigger" aria-label="Account options"
        aria-expanded={optionsOpen} onClick={() => setOptionsOpen(!optionsOpen)}>
        <Avatar className="pfp" src={user?.imageUrl} alt="" />
      </button>

      <div className={`options-container ${optionsOpen ? "open" : ""}`} inert={!optionsOpen}>
        <button onClick={handleClick}>
          <AccountSvg />
          <span>Profile</span>
        </button>
        <a href="/auth/sign-in">
          <ArrowLeftRight size={15} aria-hidden="true" />
          <span>Switch account</span>
        </a>
        <button className='logout-nav' onClick={handleSignOut}>
          <LogoutSvg />
          <span>logout</span>
        </button>
      </div>
    </div>
  );
}
