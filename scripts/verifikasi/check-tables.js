const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
(async () => {
  const ov = await db.topicOverride.count();
  const ga = await db.gameAttempt.count();
  const qz = await db.customQuiz.count();
  console.log('TopicOverride tersisa:', ov, '| GameAttempt tersisa:', ga, '| CustomQuiz total:', qz);
  await db.$disconnect();
})();
