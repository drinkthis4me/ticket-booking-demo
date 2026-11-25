export function SignUpFormSkeleton() {
  return (
    <div className="mt-6" data-slot="sign-up-form-skeleton" aria-busy="true" aria-hidden="true">
      <div className="flex flex-col gap-6">
        <div>
          <p className="type-caption text-concrete mb-2">Email</p>
          <div className="bg-concrete h-12 w-full" />
        </div>
        <div>
          <p className="type-caption text-concrete mb-2">Password</p>
          <div className="bg-concrete h-12 w-full" />
          <p className="type-caption text-concrete mt-1">Use at least 8 characters.</p>
        </div>
        <div>
          <p className="type-caption text-concrete mb-2">Confirm password</p>
          <div className="bg-concrete h-12 w-full" />
        </div>
      </div>

      <div className="bg-concrete mt-8 inline-flex h-12 w-full items-center justify-center px-6 text-base font-medium text-transparent md:w-auto">
        Create account
      </div>

      <p className="type-caption text-concrete mt-6">
        By creating an account you agree to the Terms and Privacy Policy.
      </p>
      <p className="type-small text-concrete mt-4">Already have an account? Sign in.</p>
    </div>
  );
}
