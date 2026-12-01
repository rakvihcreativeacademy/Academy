export type PaymentSettings = {
  id: 'default';
  qr_image_url: string | null;
  qr_image_path: string | null;
  account_holder: string;
  account_number: string;
  branch_ifsc: string;
  upi_id: string;
  upi_number: string;
  branch_name: string;
  branch_address: string;
  updated_at?: string;
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  id: 'default',
  qr_image_url: null,
  qr_image_path: null,
  account_holder: 'RAKVIH FOUNDATION',
  account_number: '8549943535',
  branch_ifsc: 'KKBK0008034',
  upi_id: '8549942525@kotak',
  upi_number: '8549942525',
  branch_name: 'YELAHANKA',
  branch_address:
    '687, MIG, SECTOR A, YELAHANKA NEW TOWN\nNEW 3RD STAGE EXTENSION, BANGALORE,\nYelahanka 560064',
};
