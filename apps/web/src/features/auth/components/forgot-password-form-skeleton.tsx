export function ForgotPasswordFormSkeleton() {
  return (
    <div
      className="mt-6"
      data-slot="forgot-password-form-skeleton"
      aria-busy="true"
      aria-hidden="true"
    >
      <div className="flex flex-col gap-6">
        <div>
          <p className="type-caption text-concrete mb-2">Email</p>
          <div className="bg-concrete h-12 w-full" />
        </div>
      </div>

      <div className="bg-concrete mt-8 inline-flex h-12 w-full items-center justify-center px-6 text-base font-medium text-transparent md:w-auto">
        Send reset link
      </div>

      <p className="type-small text-concrete mt-6">Remembered it? Back to sign in.</p>
    </div>
  );
}
