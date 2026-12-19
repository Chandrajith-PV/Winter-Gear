// Domain constants shared by every feature (match the proposal's DynamoDB values).
export const CATEGORIES = ['Boots', 'Gloves', 'Jackets', 'Goggles', 'Thermals']
export const LOCATIONS = ['Srinagar', 'Gulmarg', 'Pahalgam', 'Sonamarg']

export const ROLES = { CUSTOMER: 'CUSTOMER', SHOP_OWNER: 'SHOP_OWNER', ADMIN: 'ADMIN' }
export const APPROVAL = { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' }
export const BOOKING_STATUS = ['PENDING', 'CONFIRMED', 'READY', 'COLLECTED', 'RETURNED', 'CANCELLED']
