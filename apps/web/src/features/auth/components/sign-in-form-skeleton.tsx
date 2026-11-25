export function SignInFormSkeleton() {
  return (
    <div className="mt-6" data-slot="sign-in-form-skeleton" aria-busy="true" aria-hidden="true">
      <div className="flex flex-col gap-6">
        <div>
          <p className="type-caption text-concrete mb-2">Email</p>
          <div className="bg-concrete h-12 w-full" />
        </div>
        <div>
          <p className="type-caption text-concrete mb-2">Password</p>
          <div className="bg-concrete h-12 w-full" />
        </div>
      </div>

      <div className="bg-concrete mt-8 inline-flex h-12 w-full items-center justify-center px-6 text-base font-medium text-transparent md:w-auto">
        Sign in
      </div>

      <div className="mt-6 flex flex-col gap-y-6">
        <p className="type-small text-concrete">Forgot password?</p>
        <p className="type-small text-concrete">New to LiveTickets? Create an account.</p>
      </div>
    </div>
  );
}
