import type { ReactNode } from "react";

export function Bone({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`bone ${className}`} />;
}

function Frame({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">Loading</span>
      {children}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Frame className="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 pb-16 md:grid-cols-[1.15fr_0.85fr]">
      <div>
        <Bone className="h-3 w-40" />
        <Bone className="mt-4 h-16 w-full max-w-xl" />
        <Bone className="mt-3 h-16 w-4/5 max-w-lg" />
        <Bone className="mt-6 h-5 w-full max-w-md" />
        <Bone className="mt-2 h-5 w-2/3 max-w-sm" />
        <div className="mt-8 flex gap-3">
          <Bone className="h-11 w-28" />
          <Bone className="h-11 w-24" />
        </div>
      </div>
      <Bone className="mx-auto h-72 w-full max-w-sm" />
    </Frame>
  );
}

export function ListsSkeleton() {
  return (
    <Frame className="mx-auto max-w-3xl px-5 pb-20">
      <Bone className="h-3 w-16" />
      <Bone className="mt-3 h-12 w-64" />
      <div className="mt-8 space-y-4">
        <Bone className="h-16 w-full" />
        <Bone className="h-16 w-full" />
        <Bone className="h-16 w-full" />
      </div>
    </Frame>
  );
}

export function PeopleSkeleton() {
  return (
    <Frame className="mx-auto max-w-5xl px-5 pb-20">
      <Bone className="h-3 w-16" />
      <Bone className="mt-3 h-12 w-80 max-w-full" />
      <Bone className="mt-4 h-4 w-full max-w-xl" />
      <Bone className="mt-6 h-10 w-full max-w-sm" />
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Bone className="h-40 w-full" />
        <Bone className="h-40 w-full" />
        <Bone className="h-40 w-full" />
        <Bone className="h-40 w-full" />
      </div>
    </Frame>
  );
}

export function ProfileSkeleton() {
  return (
    <Frame className="mx-auto max-w-3xl px-5 pb-20">
      <div className="flex items-end gap-5">
        <Bone className="bone-round h-[7.5rem] w-[7.5rem]" />
        <div className="flex-1">
          <Bone className="h-3 w-24" />
          <Bone className="mt-3 h-12 w-64 max-w-full" />
        </div>
      </div>
      <Bone className="mt-6 h-5 w-full max-w-xl" />
      <Bone className="mt-2 h-5 w-4/5 max-w-lg" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <Bone className="h-16 w-full" />
        <Bone className="h-16 w-full" />
      </div>
      <Bone className="mt-12 h-10 w-56" />
      <div className="mt-4 space-y-3">
        <Bone className="h-20 w-full" />
        <Bone className="h-20 w-full" />
      </div>
    </Frame>
  );
}

export function EditorSkeleton() {
  return (
    <Frame className="mx-auto grid max-w-5xl gap-12 px-5 pb-20 lg:grid-cols-2">
      <div className="space-y-4">
        <Bone className="h-3 w-20" />
        <Bone className="h-12 w-72 max-w-full" />
        <Bone className="h-4 w-full" />
        <div className="flex items-center gap-4">
          <Bone className="bone-round h-[7.5rem] w-[7.5rem]" />
          <Bone className="h-10 w-40" />
        </div>
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
        <Bone className="h-24 w-full" />
        <Bone className="h-24 w-full" />
      </div>
      <div className="space-y-4">
        <Bone className="h-3 w-24" />
        <Bone className="h-10 w-48" />
        <Bone className="h-10 w-full" />
        <Bone className="h-28 w-full" />
        <Bone className="h-28 w-full" />
      </div>
    </Frame>
  );
}

export function OccasionSkeleton() {
  return (
    <Frame className="mx-auto grid w-full max-w-5xl gap-10 px-5 pb-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.7fr)]">
      <div>
        <Bone className="h-3 w-28" />
        <Bone className="mt-3 h-14 w-full max-w-lg" />
        <Bone className="mt-3 h-5 w-40" />
        <Bone className="mt-6 h-24 w-full" />
        <Bone className="mt-8 h-28 w-28 bone-round" />
        <div className="mt-6 flex gap-2">
          <Bone className="h-10 w-24" />
          <Bone className="h-10 w-32" />
        </div>
        <div className="mt-8 space-y-3">
          <Bone className="h-24 w-full" />
          <Bone className="h-24 w-full" />
          <Bone className="h-24 w-full" />
        </div>
      </div>
      <Bone className="h-64 w-full" />
    </Frame>
  );
}

export function AuthSkeleton() {
  return (
    <Frame className="mx-auto grid max-w-4xl gap-8 px-5 pb-20 md:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-4">
        <Bone className="h-10 w-48" />
        <Bone className="h-4 w-64" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-32" />
      </div>
      <Bone className="h-48 w-full" />
    </Frame>
  );
}

export function FormSkeleton() {
  return (
    <Frame className="mx-auto max-w-xl space-y-4 px-5 pb-20">
      <Bone className="h-3 w-20" />
      <Bone className="h-12 w-72 max-w-full" />
      <Bone className="h-4 w-full" />
      <Bone className="h-20 w-full" />
      <Bone className="h-20 w-full" />
      <Bone className="h-10 w-full" />
      <Bone className="h-10 w-36" />
    </Frame>
  );
}

export function ProseSkeleton() {
  return (
    <Frame className="mx-auto max-w-2xl space-y-8 px-5 pb-20">
      <div>
        <Bone className="h-3 w-16" />
        <Bone className="mt-3 h-12 w-72 max-w-full" />
        <Bone className="mt-4 h-4 w-full" />
      </div>
      <Bone className="h-24 w-full" />
      <Bone className="h-24 w-full" />
      <Bone className="h-24 w-full" />
    </Frame>
  );
}
