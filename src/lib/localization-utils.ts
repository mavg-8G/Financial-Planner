
import type { DateFilterOption, PaymentMethodType, AppLanguageCode } from './constants';

const dateFilterTranslations: Record<DateFilterOption, Record<AppLanguageCode, string>> = {
  'Today': { en: 'Today', es: 'Hoy' },
  'This Week': { en: 'This Week', es: 'Esta Semana' },
  'This Month': { en: 'This Month', es: 'Este Mes' },
  'This Year': { en: 'This Year', es: 'Este Año' },
};

export function getTranslatedDateFilterOption(option: DateFilterOption, lang: AppLanguageCode): string {
  return dateFilterTranslations[option]?.[lang] || dateFilterTranslations[option]?.['en'] || option;
}

const paymentMethodTypeTranslations: Record<PaymentMethodType, Record<AppLanguageCode, string>> = {
  'Bank Account': { en: 'Bank Account', es: 'Cuenta Bancaria' },
  'Credit Card': { en: 'Credit Card', es: 'Tarjeta de Crédito' },
  'Cash': { en: 'Cash', es: 'Efectivo' },
  'Investment Account': { en: 'Investment Account', es: 'Cuenta de Inversión'},
  'Other': { en: 'Other', es: 'Otro' },
};

export function getTranslatedPaymentMethodType(type: PaymentMethodType, lang: AppLanguageCode): string {
  return paymentMethodTypeTranslations[type]?.[lang] || paymentMethodTypeTranslations[type]?.['en'] || type;
}

export const commonTranslations = {
  loading: { en: 'Loading...', es: 'Cargando...' },
  noData: { en: 'No data to display.', es: 'No hay datos para mostrar.' },
  error: { en: 'Error', es: 'Error' },
  success: { en: 'Success', es: 'Éxito' },
  add: { en: 'Add', es: 'Añadir' },
  edit: { en: 'Edit', es: 'Editar' },
  delete: { en: 'Delete', es: 'Eliminar' },
  save: { en: 'Save', es: 'Guardar' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
  areYouSure: { en: 'Are you sure?', es: '¿Estás seguro?' },
  actionCannotBeUndone: { en: 'This action cannot be undone.', es: 'Esta acción no se puede deshacer.' },
  selectPlaceholder: { en: 'Select an option', es: 'Selecciona una opción'},
  // Add more common translations here as needed
};

