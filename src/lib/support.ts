export const topics = [
  'General question',
  'Bug report',
  'Feature request',
  'Something else',
];
export const messageLimit = 3000;
export const emailLimit = 254;

export function supportEmail(
  title: string,
  topic: string,
  email: string,
  message: string,
) {
  return {
    subject: `[${title} support] ${topic}`,
    text: `App: ${title}\nReply to: ${email}\n\n${message}`,
  };
}
