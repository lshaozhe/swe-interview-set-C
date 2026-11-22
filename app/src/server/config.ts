// INTERVIEWER-ANNOTATION-START
// [DSO-02 · T1 · security] The session secret falls back to a hardcoded value (the same one appears in docker-compose).
//     Look near: 'coboard-session-secret'
// INTERVIEWER-ANNOTATION-END
export const config = {
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  sessionSecret: process.env.SESSION_SECRET || 'coboard-session-secret'
}
