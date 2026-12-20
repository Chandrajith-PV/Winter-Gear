const { CognitoIdentityProviderClient, AdminAddUserToGroupCommand, AdminDisableUserCommand, AdminEnableUserCommand } = require('@aws-sdk/client-cognito-identity-provider')

const client = new CognitoIdentityProviderClient({})

module.exports = {
  addUserToGroup: (username, groupName) =>
    client.send(new AdminAddUserToGroupCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username, GroupName: groupName })),
  disableUser: (username) => client.send(new AdminDisableUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username })),
  enableUser: (username) => client.send(new AdminEnableUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username })),
}
