import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const rawClientUrl = process.env.CLIENT_URL ?? "http://localhost:5173";
const clientOrigins = rawClientUrl
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientUrl: clientOrigins[0] ?? "http://localhost:5173",
  clientOrigins: clientOrigins.length > 0 ? clientOrigins : ["http://localhost:5173"],
  supabaseUrl: required("SUPABASE_URL"),
  supabaseKey: required("SUPABASE_PUBLISHABLE_KEY"),
};
