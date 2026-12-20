// Best-effort SNS publisher. A notification failure must never roll back a confirmed booking.
let sns
async function publish(subject, message) {
  const topicArn = process.env.SNS_TOPIC_ARN
  if (!topicArn) return { skipped: true }
  try {
    if (!sns) {
      const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns')
      sns = { client: new SNSClient({}), PublishCommand }
    }
    await sns.client.send(new sns.PublishCommand({ TopicArn: topicArn, Subject: String(subject).slice(0, 100), Message: String(message) }))
    return { sent: true }
  } catch (error) {
    console.error('SNS notification failed:', error.message)
    return { sent: false }
  }
}
module.exports = { publish }
