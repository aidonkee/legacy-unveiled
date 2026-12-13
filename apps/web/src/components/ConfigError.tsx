interface ConfigErrorProps {
  issues: string[];
}

/** Экран, который показывается вместо приложения, если сборка сделана без обязательных переменных окружения. */
const ConfigError = ({ issues }: ConfigErrorProps) => (
  <main className="min-h-screen bg-[#121212] text-white font-mono flex items-center justify-center p-6">
    <div className="max-w-xl border-2 border-[#ff007f] p-8">
      <h1 className="text-xl font-bold mb-4">Application is not configured</h1>
      <p className="text-sm text-gray-400 mb-4">
        Required environment variables are missing or invalid. See <code>apps/web/.env.example</code>.
      </p>
      <ul className="text-sm space-y-1 list-disc pl-5" aria-label="Configuration problems">
        {issues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
    </div>
  </main>
);

export default ConfigError;
