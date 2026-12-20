const { CognitoIdentityProviderClient, AdminAddUserToGroupCommand } = require('@aws-sdk/client-cognito-identity-provider')
const userService = require('../services/user.service')

const cognito = new CognitoIdentityProviderClient({})

// Cognito trigger (not an HTTP route): runs after a user verifies their email.
exports.handler = async (event) => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event
  const attrs = event.request.userAttributes
  await userService.createProfile({ ...attrs, username: event.userName })
  await cognito.send(
    new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: 'CUSTOMER' })
  )
  return event // Cognito requires the event to be returned
}
