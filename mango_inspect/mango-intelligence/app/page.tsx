'use client';
import { ChangeEvent, FormEvent, PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import packageJson from '../package.json';
import { getSupabase } from '@/lib/supabase';
import MapPanel from '@/components/MapPanel';
import QuestionnairesPanel from '@/components/QuestionnairesPanel';
import type { User } from '@supabase/supabase-js';

const APP_VERSION = process.env.NEXT_PUBLIC_MANGO_BUILD_VERSION ?? packageJson.version;
const APP_UI_EN: Record<string,string> = {
  "Elegí una contraseña nueva para tu cuenta.": "Choose a new password for your account.",
  "La contraseña debe tener al menos 8 caracteres.": "Password must be at least 8 characters long.",
  "Este correo ya tiene una cuenta. Iniciá sesión con la contraseña que elegiste anteriormente.": "This email already has an account. Sign in with the password you previously chose.",
  "Supabase no devolvió los datos de la cuenta. Intentá nuevamente.": "Supabase did not return the account details. Please try again.",
  "La cuenta se creó, pero Supabase todavía exige confirmar el correo. Para que el acceso sea automático, el administrador debe desactivar Confirm email en Authentication → Sign In / Providers → Email.": "The account was created, but Supabase still requires email confirmation. To enable automatic sign-in, the administrator must disable Confirm email under Authentication → Sign In / Providers → Email.",
  "¡Registro exitoso! Tu sesión ya está iniciada. Bienvenido a Mango Intelligence.": "Registration successful! You are now signed in. Welcome to Mango Intelligence.",
  "No se pudo iniciar la sesión. Revisá tus datos e intentá nuevamente.": "Could not sign in. Check your details and try again.",
  "Sesión iniciada correctamente.": "Signed in successfully.",
  "Seleccioná al menos una categoría y como máximo dos.": "Select at least one and no more than two categories.",
  "Indicá si al comercio le interesa utilizar la aplicación.": "Indicate whether the business is interested in using the app.",
  "El nombre del comercio no puede quedar vacío.": "The business name cannot be empty.",
  "Las contraseñas no coinciden.": "The passwords do not match.",
  "Contraseña actualizada correctamente.": "Password updated successfully.",
  "La contraseña se actualizó, pero no pudimos guardar el registro en el historial.": "Your password was updated, but we could not save the history record.",
  "Ingresá tu correo electrónico.": "Enter your email address.",
  "Si el correo está registrado, recibirás un enlace único de recuperación. Abrilo una sola vez desde este dispositivo; Mango te permitirá definir una contraseña nueva.": "If the email is registered, you will receive a one-time recovery link. Open it once on this device to set a new password.",
  "Contraseña actualizada. Ya podés ingresar a Mango Intelligence.": "Password updated. You can now sign in to Mango Intelligence.",
  "¿Eliminar este archivo?": "Delete this file?",
  "La sesión expiró. Volvé a iniciar sesión.": "Your session expired. Please sign in again.",
  "Archivo guardado en tu carpeta privada.": "File saved in your private folder.",
  "Archivo eliminado.": "File deleted.",
  "No se pudo cargar el soporte. Intentá nuevamente.": "Could not load support. Please try again.",
  "No se pudo cargar la conversación.": "Could not load the conversation.",
  "No se pudo iniciar la solicitud. Intentá nuevamente.": "Could not start the request. Please try again.",
  "La solicitud se creó, pero no se pudo enviar el primer mensaje.": "The request was created, but the first message could not be sent.",
  "No se pudo enviar el mensaje. Revisá tu conexión e intentá otra vez.": "Could not send the message. Check your connection and try again.",
  "No se pudo cerrar la conversación.": "Could not close the conversation.",
  "Conversación cerrada.": "Conversation closed.",
  "Escribí tu respuesta…": "Write your reply…",
  "Esta conversación está cerrada.": "This conversation is closed.",
  "Bandeja de conversaciones de los usuarios. Seleccioná una para responder.": "User support inbox. Select a conversation to reply.",
  "Todavía no hay solicitudes de soporte.": "There are no support requests yet.",
  "¡Hola! ¿Cómo estás? Soy": "Hello! How are you? I am",
  "Elegí qué necesitás y te voy a orientar.": "Choose what you need and I will guide you.",
  "¿Necesitás ayuda con la app?": "Need help with the app?",
  "Consultá a MangoBot sobre las funciones de Mango.": "Ask MangoBot about Mango features.",
  "¿Querés trabajar con nosotros?": "Would you like to work with us?",
  "Conocé cómo participar en el desarrollo.": "Learn how to contribute to development.",
  "Contactá directamente al equipo de Mango.": "Contact the Mango team directly.",
  "Tenés una conversación abierta": "You have an open conversation",
  "Retomar conversación": "Resume conversation",
  "Escribí tu consulta…": "Write your question…",
  "Mango Intelligence es una aplicación en desarrollo. Por el momento trabajamos a voluntad y las colaboraciones son voluntarias, sin remuneración.": "Mango Intelligence is an application in development. For now, we work voluntarily and contributions are unpaid.",
  "Si te interesa participar, podés enviarnos una solicitud y el GM se pondrá en contacto con vos desde Soporte.": "If you are interested in participating, you can send us a request and the GM will contact you through Support.",
  "Hola, quiero colaborar con Mango Intelligence. Me gustaría conocer cómo puedo participar.": "Hello, I would like to contribute to Mango Intelligence. I would like to learn how I can participate.",
  "El GM recibirá tu mensaje": "The GM will receive your message",
  "Escribí tu mensaje…": "Write your message…",
  "El GM cerró esta conversación. Podés volver al menú para iniciar otra.": "The GM closed this conversation. You can return to the menu to start another.",
  "¡Hola! ¿Cómo estás? Soy MangoBot y estoy para ayudarte. ¿Qué necesitás saber sobre Mango?": "Hello! How are you? I'm MangoBot and I'm here to help. What would you like to know about Mango?",
  "¡Hola! Soy Mango. Puedo ayudarte con funciones básicas de la aplicación.": "Hello! I'm Mango. I can help you with basic app features.",
  "¡Hola! Puedo ayudarte con funciones básicas de la aplicación.": "Hello! I can help you with basic app features.",
  "Por seguridad, Supabase permite un envío cada 60 segundos. Esperá un minuto antes de volver a solicitar el enlace.": "For security, Supabase allows one request every 60 seconds. Wait one minute before requesting another link.",
  "El correo o la contraseña no coinciden. Verificá que estés usando la contraseña elegida al crear la cuenta.": "The email or password does not match. Make sure you are using the password chosen when creating the account.",
  "Esta cuenta todavía requiere confirmar el correo. Revisá la configuración Confirm email de Supabase.": "This account still requires email confirmation. Check the Confirm email setting in Supabase.",
  "Este correo ya está registrado. Volvé a Ingresar.": "This email is already registered. Return to Sign in.",
  "La contraseña es demasiado débil. Usá al menos 8 caracteres.": "The password is too weak. Use at least 8 characters.",
  "Ocurrió un error inesperado. Intentá nuevamente.": "An unexpected error occurred. Please try again.",
  "Crear contraseña nueva": "Create a new password",
  "Ingresá y confirmá tu nueva contraseña para recuperar el acceso.": "Enter and confirm your new password to restore access.",
  "Nueva contraseña": "New password",
  "Mínimo 8 caracteres": "At least 8 characters",
  "Repetir contraseña": "Repeat password",
  "Recuperar contraseña": "Recover password",
  "Te enviaremos un enlace de acceso único, válido una sola vez, para que puedas crear una contraseña definitiva.": "We will send you a one-time access link so you can create a permanent password.",
  "Correo electrónico": "Email address",
  "Cómo te llamás": "Your name",
  "Contraseña": "Password",
  "Olvidé mi contraseña": "Forgot password",
  "Acceso protegido · Recuperación disponible por correo electrónico.": "Protected access · Email recovery available.",
  "Configuración": "Settings",
  "GESTIÓN": "BUSINESS",
  "ADMINISTRACIÓN": "ADMINISTRATION",
  "Administración de usuarios": "User administration",
  "Volver a la pestaña anterior": "Go to the previous tab",
  "Pestaña anterior": "Previous tab",
  "Ir a la pestaña siguiente": "Go to the next tab",
  "Pestaña siguiente": "Next tab",
  "ESTADÍSTICAS POR RUBRO": "STATISTICS BY CATEGORY",
  "Manifestaron interés": "Expressed interest",
  "Sin interés / pendiente": "Not interested / pending",
  "Todavía no hay comercios interesados en usar Mango dentro de este rubro.": "There are no businesses interested in using Mango in this category yet.",
  "FICHA TÉCNICA DEL COMERCIO": "BUSINESS DETAILS",
  "Teléfono de contacto": "Contact phone",
  "Interés en usar Mango": "Interest in using Mango",
  "Sí · Comercio activo": "Yes · Active business",
  "Última actualización": "Last updated",
  "Todavía no hay negocios": "There are no businesses yet",
  "Probá con otro término.": "Try another search term.",
  "Agregá el primer negocio para comenzar.": "Add the first business to get started.",
  "Interés pendiente": "Interest pending",
  "Dirección pendiente": "Address pending",
  "¿Desea confirmar la eliminación?": "Are you sure you want to delete this?",
  "Los archivos se guardan en una carpeta privada vinculada a tu usuario. Nadie más puede verlos; GM tiene permisos administrativos.": "Files are stored in a private folder linked to your account. No one else can view them; GM has administrative access.",
  "Tu carpeta está vacía": "Your folder is empty",
  "Los archivos que cargues aparecerán acá.": "Files you upload will appear here.",
  "Auditoría · Historial de actividad": "Audit · Activity history",
  "Los cambios en negocios y archivos aparecerán aquí.": "Changes to businesses and files will appear here.",
  "Acción": "Action",
  "Tema de la aplicación": "App theme",
  "Elegí el aspecto de Mango Intelligence. Los tonos naranjas de la marca se mantienen en ambos temas.": "Choose the appearance of Mango Intelligence. The brand's orange tones remain in both themes.",
  "Configuración de interfaz": "Interface settings",
  "Modifica el tamaño de los textos sin cambiar los botones principales ni la navegación.": "Changes text size without changing main buttons or navigation.",
  "Más pequeño": "Smaller",
  "Más grande": "Larger",
  "Ajustá la luminosidad del fondo en ambos temas.": "Adjust the background brightness in both themes.",
  "EXPORTACIÓN ADMINISTRATIVA": "ADMINISTRATIVE EXPORT",
  "Cambiar contraseña": "Change password",
  "Podés cambiar tu contraseña desde tu cuenta o recuperar el acceso mediante el enlace enviado a tu correo electrónico.": "You can change your password from your account or recover access using the link sent to your email.",
  "Repetir nueva contraseña": "Repeat new password",
  "Historial de cambios de contraseña": "Password change history",
  "Todavía no hay cambios de contraseña registrados.": "No password changes have been recorded yet.",
  "Recuperación de cuenta": "Account recovery",
  "Cerrar sesión": "Sign out",
  "Colaboración": "Contribute",
  "Enviar": "Send",
  "Teléfono": "Phone",
  "Dirección": "Address",
  "Interés en Mango": "Interest in Mango",
  "Archivo": "File",
  "Propietario:": "Owner:",
  "Actualizado": "Updated",
"Cargando Mango Intelligence…": "Loading Mango Intelligence…",
  "ACTUALIZAR CONTRASEÑA": "UPDATE PASSWORD",
  "Crear cuenta": "Create account",
  "Tu centro de control para gestionar y analizar negocios.": "Your control center to manage and analyze businesses.",
  "ENVIAR ENLACE ÚNICO": "SEND ONE-TIME LINK",
  "Recordar usuario": "Remember me",
  "Panel de negocios": "Business dashboard",
  "Archivos privados": "Private files",
  "Mi cuenta": "My Account",
  "Un comercio puede contar en hasta dos rubros": "A business can be listed in up to two categories",
  "Ver comercios activos": "View active businesses",
  "Crear, compartir y revisar respuestas": "Create, share, and review responses",
  "Registrar un nuevo comercio": "Register a new business",
  "Tus comercios": "Your businesses",
  "COMERCIOS ACTIVOS": "ACTIVE BUSINESSES",
  "HISTORIAL DE LOCALES": "BUSINESS HISTORY",
  "Todos los comercios registrados": "All registered businesses",
  "Buscar negocio…": "Search businesses…",
  "Nombre del comercio": "Business name",
  "Eliminar comercio": "Delete business",
  "Usuarios registrados": "Registered users",
  "Los roles se administran desde la base de datos; no se pueden elevar permisos desde esta pantalla.": "Roles are managed in the database; permissions cannot be elevated from this screen.",
  "Mis archivos": "My files",
  "Subir archivo": "Upload file",
  "Archivo guardado": "File saved",
  "Cuenta de usuario": "User account",
  "Enviar base de datos": "Send database",
  "Cambio desde Mi cuenta": "Changed from My Account",
  "Bandeja de soporte": "Support inbox",
  "MENSAJES DE USUARIOS": "USER MESSAGES",
  "Cerrar bandeja": "Close inbox",
  "Hola, necesito hablar con soporte de Mango.": "Hello, I need to contact Mango support.",
  "Consulta de soporte": "Support request",
  "Hablar con soporte": "Contact support",
  "Soporte Mango": "Mango Support",
  "Conversación cerrada": "Conversation closed",
  "Cerrar asistente Mango": "Close Mango assistant",
  "Abrir asistente Mango": "Open Mango assistant",
  "Asistente Mango": "Mango assistant",
  "Mango asistente": "Mango assistant",
  "Ayuda básica de la app": "Basic app help",
  "¿En qué te ayudo?": "How can I help?",
  "Puedo orientarte sobre las funciones disponibles en Mango. Contame si tu consulta es sobre Negocios, Cuestionarios, Mapa, Archivos o Configuración.": "I can guide you through Mango's available features. Ask me about Businesses, Questionnaires, Map, Files, or Settings.",
  "En Negocios, entrá en Cuestionarios. Desde allí podés crear y editar tus formularios, compartir el enlace y revisar las respuestas recibidas.": "In Businesses, open Questionnaires to create and edit forms, share links, and review responses.",
  "En la pestaña Negocios podés registrar comercios, consultar sus datos y administrarlos desde el listado.": "In the Businesses tab, you can register businesses, view their details, and manage them from the list.",
  "En Mapa podés consultar las ubicaciones que tu cuenta tiene permiso para ver. Para compartir la tuya, activá la opción correspondiente dentro del mapa.": "In Map, you can view locations available to your account. To share your own, enable the corresponding option in the map.",
  "En Archivos podés cargar, descargar y eliminar documentos de tu espacio privado.": "In Files, you can upload, download, and delete documents in your private workspace.",
  "En Configuración podés elegir el tema, ajustar el brillo del fondo y modificar el tamaño de los textos.": "In Settings, you can choose a theme, adjust background brightness, and change text size.",
  "Si ya ingresaste, podés cambiar la contraseña desde Mi cuenta. Si no podés entrar, usá “Olvidé mi contraseña” en el inicio.": "If you are signed in, you can change your password in My Account. If you cannot sign in, use “Forgot password” on the sign-in screen.",
  "Si necesitás asistencia personal, volvé al menú de Soporte y elegí “Hablar con soporte”. Esa opción le envía un mensaje directamente al GM.": "For personal assistance, open Support and choose “Contact support”. This sends a message directly to the GM.",
  "En Negocios, tocá Cuestionarios para crear hasta dos formularios, editar preguntas y opciones, compartir el enlace y consultar las respuestas en Historial de formularios.": "In Businesses, open Questionnaires to create up to two forms, edit questions and options, share a link, and view responses in Form History.",
  "En Negocios, elegí Agregar un negocio para cargar un comercio. Después podés buscarlo y consultar sus datos desde el listado.": "In Businesses, choose Add a business to register it. You can then find it and view its details in the list.",
  "Abrí Mapa desde la navegación inferior. Allí podés consultar las ubicaciones disponibles según los permisos de tu cuenta.": "Open Map from the navigation bar to view locations available to your account.",
  "En Mi cuenta podés elegir el tema claro u oscuro. En el tema oscuro también podés ajustar el brillo del fondo.": "In My Account, you can choose the light or dark theme. You can also adjust the background brightness.",
  "En Mi cuenta, dentro de Configuración de interfaz, usá Aumento de fuente para ajustar el tamaño de los textos.": "In My Account, under Interface Settings, use Font Size to adjust text size.",
  "Entrá en Archivos para subir, descargar o eliminar documentos guardados en tu espacio.": "Open Files to upload, download, or delete documents in your workspace.",
  "Desde Mi cuenta podés cambiar tu contraseña. Si no podés ingresar, usá Olvidé mi contraseña en la pantalla de acceso.": "You can change your password in My Account. If you cannot sign in, use Forgot password on the sign-in screen.",
  "Puedo responder únicamente consultas básicas sobre cómo usar Mango: Negocios, Cuestionarios, Mapa, Archivos, Mi cuenta y configuración.": "I can answer basic questions about using Mango: Businesses, Questionnaires, Map, Files, My Account, and settings.",
  "Bienvenido a Mango Intelligence": "Welcome to Mango Intelligence",
  "BIENVENIDO A MANGO": "WELCOME TO MANGO",
  "Versión": "Version",
  "ACCOUNT RECOVERY": "ACCOUNT RECOVERY",
  "Guardando…": "Saving…",
  "INTELLIGENCE PLATFORM": "INTELLIGENCE PLATFORM",
  "Bienvenido de nuevo": "Welcome back",
  "nombre@empresa.com": "name@company.com",
  "Enviando…": "Sending…",
  "Nombre y apellido": "Full name",
  "Procesando…": "Processing…",
  "Ingresar": "Sign in",
  "Crear una cuenta": "Create an account",
  "Volver a ingresar": "Back to sign in",
  "WORKSPACE": "WORKSPACE",
  "Negocios": "Businesses",
  "Archivos": "Files",
  "Mapa de comercios": "Business map",
  "Mapa": "Map",
  "Usuarios": "Users",
  "Administrador GM": "GM Administrator",
  "Usuario": "User",
  "CONTROL": "CONTROL",
  "ARCHIVOS": "FILES",
  "MAPA": "MAP",
  "CUENTA": "ACCOUNT",
  "Registro de actividad": "Activity log",
  "← Anterior": "← Previous",
  "Siguiente →": "Next →",
  "Actualizar": "Refresh",
  "Cuestionarios": "Questionnaires",
  "Agregar un negocio": "Add a business",
  "Comercios registrados": "Registered businesses",
  "Base global": "Global database",
  "Interesados en la app": "Interested in the app",
  "Seguimiento comercial": "Business follow-up",
  "Activo": "Active",
  "Cerrar": "Close",
  "Representante": "Representative",
  "No informado": "Not provided",
  "Rubros": "Categories",
  "No informada": "Not provided",
  "Fecha de registro": "Registration date",
  "Observaciones": "Notes",
  "Sin observaciones": "No notes",
  "Sin resultados": "No results",
  "Guardar": "Save",
  "Cancelar": "Cancel",
  "Representante sin cargar": "Representative not provided",
  "Interesado en la app": "Interested in the app",
  "No interesado": "Not interested",
  "Sí": "Yes",
  "No": "No",
  "Eliminado": "Deleted",
  "Editar nombre": "Edit name",
  "ACCESS CONTROL": "ACCESS CONTROL",
  "Correo": "Email",
  "Rol": "Role",
  "ID": "ID",
  "PRIVATE STORAGE": "PRIVATE STORAGE",
  "Descargar": "Download",
  "Eliminar": "Delete",
  "CONTROL Y SEGURIDAD": "CONTROL & SECURITY",
  "Sin actividad registrada": "No activity recorded",
  "Fecha": "Date",
  "Entidad": "Entity",
  "Actor": "Actor",
  "Sistema": "System",
  "AYUDA": "HELP",
  "Abrí el chat con Mango para resolver tus dudas.": "Open the Mango chat to get help.",
  "PREFERENCIAS DE APARIENCIA": "APPEARANCE PREFERENCES",
  "Idioma": "Language",
  "Tono": "Tone",
  "Oscuro": "Dark",
  "Fondo oscuro": "Dark background",
  "Claro": "Light",
  "Fondo claro": "Light background",
  "ACCESIBILIDAD": "ACCESSIBILITY",
  "Aumento de fuente": "Font size",
  "Vista previa: Mango Intelligence": "Preview: Mango Intelligence",
  "Brillo": "Brightness",
  "Reducir animaciones": "Reduce animations",
  "Menos movimiento en transiciones y elementos de la interfaz.": "Less motion in transitions and interface elements.",
  "SECURITY HISTORY": "SECURITY HISTORY",
  "Fecha y hora": "Date and time",
  "Motivo": "Reason",
  "Abrir consultas de soporte": "Open support requests",
  "pendientes": "pending",
  "Abrir historial de soporte": "Open support history",
  "Soporte": "Support",
  "ASISTENCIA": "ASSISTANCE",
  "← Volver": "← Back",
  "Cerrada": "Closed",
  "Abierta": "Open",
  "y estoy para ayudarte.": "and I'm here to help.",
  "MangoBot · Ayuda con la app": "MangoBot · App help",
  "Colaborar con Mango": "Contribute to Mango",
  "Ahora no": "Not now",
  "Quiero colaborar": "I want to contribute",
};
function translateAppText(language: 'es'|'en', es: string, en?: string) { return language === 'en' ? (en ?? APP_UI_EN[es] ?? es) : es; }

type Profile = { id: string; email: string; display_name: string | null; role: 'standard' | 'gm' };
type Business = { id: string; owner_id: string; name: string; description: string | null; representative_name: string | null; contact_phone: string | null; categories: string[]; address: string | null; interested_in_app: boolean | null; created_at: string; updated_at: string; deleted_at: string | null };
const BUSINESS_CATEGORIES = ['Gastronomía', 'Indumentaria', 'Cosméticos', 'Deporte', 'Salud', 'Educación', 'Otros'];
type Audit = { id: number; actor_id: string | null; business_id: string | null; action: string; entity_type: string; entity_id: string | null; details: Record<string, unknown>; created_at: string };
type StoredFile = { name: string; id: string; created_at?: string; metadata?: { size?: number; mimetype?: string } };
type PasswordChange = { id: number; user_id: string; source: 'account' | 'recovery'; changed_at: string };
type WorkspaceTab = 'businesses' | 'users' | 'activity' | 'files' | 'account' | 'map';
const supabase = () => getSupabase();
function auditActionLabel(action: string, language: 'es'|'en' = 'es') {
  const labels = language === 'en'
    ? { create: 'Business created', update: 'Business updated', delete: 'Business deleted', password_change: 'Password changed', file_upload: 'File uploaded', file_delete: 'File deleted' }
    : { create: 'Comercio creado', update: 'Comercio actualizado', delete: 'Comercio eliminado', password_change: 'Contraseña modificada', file_upload: 'Archivo cargado', file_delete: 'Archivo eliminado' };
  return (labels as Record<string,string>)[action] ?? action;
}
function auditDescription(item: Audit, language: 'es'|'en' = 'es') {
  const english = language === 'en';
  const before = item.details?.before && typeof item.details.before === 'object' ? item.details.before as Record<string,unknown> : null;
  const after = item.details?.after && typeof item.details.after === 'object' ? item.details.after as Record<string,unknown> : null;
  if (item.action === 'create') return english ? 'A new business was registered.' : 'Se registró un nuevo comercio.';
  if (item.action === 'delete') return english ? 'The business was marked as deleted and kept in history.' : 'El comercio se marcó como eliminado y se conservó en el historial.';
  if (item.action === 'password_change') return english ? (item.details?.source === 'recovery' ? 'Password changed through account recovery.' : 'Password changed from My Account.') : (item.details?.source === 'recovery' ? 'Contraseña cambiada mediante recuperación de cuenta.' : 'Contraseña cambiada desde Mi cuenta.');
  if (item.action === 'file_upload' || item.action === 'file_delete') return String(item.details?.file_name ?? 'Archivo');
  if (before && after) {
    const labels: Record<string,string> = english ? { name:'Name', representative_name:'Representative', contact_phone:'Phone', categories:'Categories', address:'Address', interested_in_app:'Interest in Mango', description:'Notes' } : { name:'Nombre', representative_name:'Representante', contact_phone:'Teléfono', categories:'Rubros', address:'Dirección', interested_in_app:'Interés en Mango', description:'Observaciones' };
    const changed = Object.keys(labels).filter(key => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null));
    return changed.length ? (english ? 'Fields changed: ' : 'Campos modificados: ') + changed.map(key => labels[key]).join(', ') + '.' : (english ? 'Business changes were saved.' : 'Se guardaron cambios en el comercio.');
  }
  return english ? 'An application change was recorded.' : 'Se registró un cambio en la aplicación.';
}

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [passwordHistory, setPasswordHistory] = useState<PasswordChange[]>([]);
  const [tab, setTab] = useState<WorkspaceTab>('businesses');
  const [tabHistory, setTabHistory] = useState<WorkspaceTab[]>(['businesses']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [businessCategories, setBusinessCategories] = useState<string[]>([]);
  const [businessAddress, setBusinessAddress] = useState('');
  const [interestedInApp, setInterestedInApp] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editingBusinessNameId, setEditingBusinessNameId] = useState<string | null>(null);
  const [businessNameDraft, setBusinessNameDraft] = useState('');
  const [confirmDeleteBusinessId, setConfirmDeleteBusinessId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'updating' | 'finished' | null>(null);
  const [welcomeScreen, setWelcomeScreen] = useState(false);
  const welcomeSessionRef = useRef<string | null>(null);
  const justUpdatedRef = useRef(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordRepeat, setNewPasswordRepeat] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [fontScale, setFontScale] = useState(100);
  const [darkBrightness, setDarkBrightness] = useState(38);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [language, setLanguage] = useState<'es'|'en'>('es');
  const english = language === 'en';
  const tr = (es: string, en?: string) => translateAppText(language, es, en);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  useEffect(() => {
    let timer: number | undefined;
    const updateConnection = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (online) {
        setShowOnlineStatus(true);
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => setShowOnlineStatus(false), 3200);
      } else {
        setShowOnlineStatus(false);
        if (timer) window.clearTimeout(timer);
      }
    };
    updateConnection();
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
      if (timer) window.clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('mango.update-finished') === 'true') {
        window.sessionStorage.removeItem('mango.update-finished');
        justUpdatedRef.current = true;
        setUpdateStatus('finished');
      }
    } catch { /* El almacenamiento de sesión puede estar deshabilitado. */ }
  }, []);
  useEffect(() => {
    if (updateStatus !== 'finished' || loading) return;
    const timer = window.setTimeout(() => setUpdateStatus(null), 1300);
    return () => window.clearTimeout(timer);
  }, [updateStatus, loading]);
  useEffect(() => {
    let active = true;
    const checkForUpdates = async () => {
      try {
        const response = await fetch('/api/version', { cache: 'no-store' });
        if (!response.ok) return;
        const latest = await response.json();
        if (active && typeof latest.version === 'string') setUpdateAvailable(latest.version !== APP_VERSION);
      } catch { /* La comprobación se reintentará en el siguiente ciclo. */ }
    };
    void checkForUpdates();
    const timer = window.setInterval(() => void checkForUpdates(), 60000);
    window.addEventListener('focus', checkForUpdates);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', checkForUpdates); };
  }, []);
  const categoryLabel = (category: string) => tr(category, ({'Gastronomía':'Food & dining','Indumentaria':'Clothing','Cosméticos':'Cosmetics','Deporte':'Sports','Salud':'Health','Educación':'Education','Otros':'Other'} as Record<string,string>)[category]);
  const [showQuestionnaires, setShowQuestionnaires] = useState(false);
  const [hiddenFloatingIcons, setHiddenFloatingIcons] = useState<string[]>([]);
  const [floatingDrag, setFloatingDrag] = useState<{ id: string; active: boolean } | null>(null);
  const floatingDragRef = useRef<{ id: string; startX: number; startY: number; element: HTMLElement; moved: boolean } | null>(null);
  function handleAppPointerDown(e: PointerEvent<HTMLElement>) {
    const target = (e.target as HTMLElement).closest('[data-dismiss-icon]') as HTMLElement | null;
    if (target && e.button === 0 && target.dataset.dismissIcon) {
      // En escritorio, el puntero debe conservar el click nativo del botón.
      // En táctil permitimos arrastrar, pero no capturamos el puntero en app-shell:
      // esa captura cambiaba el destino del click y dejaba inaccesibles Mango y Soporte.
      if (e.pointerType === 'mouse') return;
      floatingDragRef.current = { id: target.dataset.dismissIcon, startX: e.clientX, startY: e.clientY, element: target, moved: false };
      return;
    }
    handleSwipeStart(e);
  }
  function handleAppPointerMove(e: PointerEvent<HTMLElement>) {
    const drag = floatingDragRef.current;
    if (!drag) { handleSwipeMove(e); return; }
    const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
    if (!drag.moved) return;
    const active = Math.hypot(e.clientX - window.innerWidth / 2, e.clientY - window.innerHeight / 2) < 58;
    drag.element.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(1.08)';
    setFloatingDrag({ id: drag.id, active });
    e.preventDefault();
  }
  function handleAppPointerUp(e: PointerEvent<HTMLElement>) {
    const drag = floatingDragRef.current;
    if (!drag) { handleSwipeEnd(); return; }
    const dismiss = drag.moved && Math.hypot(e.clientX - window.innerWidth / 2, e.clientY - window.innerHeight / 2) < 58;
    drag.element.style.transform = '';
    if (dismiss) setHiddenFloatingIcons(items => items.includes(drag.id) ? items : [...items, drag.id]);
    floatingDragRef.current = null;
    setFloatingDrag(null);
  }
  function handleAppPointerCancel(e: PointerEvent<HTMLElement>) {
    if (!floatingDragRef.current) { handleSwipeCancel(); return; }
    if (floatingDragRef.current) floatingDragRef.current.element.style.transform = '';
    floatingDragRef.current = null;
    setFloatingDrag(null);
  }

  useEffect(() => {
    try {
      const savedLanguage = window.localStorage.getItem('mango.language');
      if (savedLanguage === 'es' || savedLanguage === 'en') setLanguage(savedLanguage);
    } catch { /* Preferencia local no disponible. */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    try { window.localStorage.setItem('mango.language', language); } catch { /* Preferencia no persistible. */ }
  }, [language]);
  useEffect(() => {
    try {
      const savedScale = Number(window.localStorage.getItem('mango.font-scale'));
      if (Number.isFinite(savedScale) && savedScale >= 85 && savedScale <= 125) setFontScale(savedScale);
    } catch { /* Preferencia local no disponible. */ }
  }, []);
  useEffect(() => {
    try { window.localStorage.setItem('mango.font-scale', String(fontScale)); } catch { /* Preferencia no persistible. */ }
  }, [fontScale]);
  const swipeStart = useRef<{ x: number; y: number; horizontal: boolean; lastX: number; lastTime: number; velocity: number } | null>(null);
  const swipeDelta = useRef(0);
  const navPointerActive = useRef(false);
  const navPointerMoved = useRef(false);
  const swipeSession = useRef<{
    originalTab: WorkspaceTab;
    nextTab: WorkspaceTab;
    direction: 'forward' | 'backward';
    width: number;
    clone: HTMLElement;
    brand: HTMLElement;
    shell: HTMLElement;
  } | null>(null);

  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem('mango.remembered-email');
      const shouldRemember = window.localStorage.getItem('mango.remember-session') !== 'false';
      setRememberMe(shouldRemember);
      if (shouldRemember && savedEmail) setEmail(savedEmail);
    } catch { /* El almacenamiento puede estar deshabilitado en algunos navegadores. */ }
  }, []);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('mango.theme');
      if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
    } catch { /* Preferencia local no disponible. */ }
  }, []);

  useEffect(() => {
    try {
      const savedBrightness = Number(window.localStorage.getItem('mango.dark-brightness'));
      if (Number.isFinite(savedBrightness) && savedBrightness >= 0 && savedBrightness <= 100) setDarkBrightness(savedBrightness);
      setReduceMotion(window.localStorage.getItem('mango.reduce-motion') === 'true');
    } catch { /* Preferencias locales no disponibles. */ }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem('mango.theme', theme); } catch { /* Preferencia no persistible. */ }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const mix = (from: string, to: string, amount: number) => {
      const a = from.match(/[a-f0-9]{2}/gi) || [];
      const b = to.match(/[a-f0-9]{2}/gi) || [];
      return '#' + a.map((part, index) => Math.round(parseInt(part, 16) + (parseInt(b[index], 16) - parseInt(part, 16)) * amount).toString(16).padStart(2, '0')).join('');
    };
    if (theme === 'dark') {
      const level = Math.max(0, Math.min(100, darkBrightness)) / 100;
      const amount = level * 0.96;
      root.style.setProperty('--bg', mix('#09090d', '#555563', amount));
      root.style.setProperty('--panel', mix('#14141a', '#62626e', amount));
      root.style.setProperty('--panel2', mix('#1c1c24', '#70707c', amount));
      root.style.setProperty('--mango-brightness-overlay', String(level * 0.20));
      root.style.setProperty('--mango-brightness-glow', String(level));
    } else {
      const level = Math.max(0, Math.min(100, darkBrightness)) / 100;
      root.style.setProperty('--bg', mix('#d8d5ce', '#ffffff', level));
      root.style.setProperty('--panel', mix('#e5e2db', '#ffffff', level));
      root.style.setProperty('--panel2', mix('#dcd9d1', '#faf8f5', level));
      root.style.setProperty('--mango-light-filter', `brightness(${0.88 + level * 0.24}) saturate(${0.82 + level * 0.62})`);
      root.style.removeProperty('--mango-brightness-overlay');
      root.style.removeProperty('--mango-brightness-glow');
    }
    try { window.localStorage.setItem('mango.dark-brightness', String(darkBrightness)); } catch { /* Preferencia no persistible. */ }
  }, [theme, darkBrightness]);

  useEffect(() => {
    const root = document.documentElement;
    if (reduceMotion) root.dataset.reduceMotion = 'true';
    else delete root.dataset.reduceMotion;
    try { window.localStorage.setItem('mango.reduce-motion', String(reduceMotion)); } catch { /* Preferencia no persistible. */ }
  }, [reduceMotion]);

  useEffect(() => {
    let alive = true;
    const init = async () => {
      try {
        const { data: { session } } = await supabase().auth.getSession();
        if (!alive) return;
        const current = session?.user ?? null;
        setUser(current);
        if (current) {
          const shouldShowWelcome = !justUpdatedRef.current && welcomeSessionRef.current !== current.id;
          if (shouldShowWelcome) {
            welcomeSessionRef.current = current.id;
            const welcomeStartedAt = Date.now();
            setWelcomeScreen(true);
            await loadWorkspace(current.id);
            await new Promise(resolve => window.setTimeout(resolve, Math.max(0, 1700 - (Date.now() - welcomeStartedAt))));
            if (alive) setWelcomeScreen(false);
          } else {
            await loadWorkspace(current.id);
          }
        }
      } catch (e) { if (alive) setError(errText(e)); }
      finally { if (alive) setLoading(false); }
    };
    void init();
    const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === 'PASSWORD_RECOVERY') { setRecoveryMode(true); setTab('account'); setError(''); setMessage('Elegí una contraseña nueva para tu cuenta.'); }
      setUser(session?.user ?? null);
      // El inicio de sesión ya carga el espacio desde handleAuth; evitar una segunda carga duplicada.
      if (!session?.user) { welcomeSessionRef.current = null; setProfile(null); setBusinesses([]); setUsers([]); setAudit([]); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  async function loadWorkspace(uid: string) {
    const { data: p, error: pe } = await supabase().from('profiles').select('id,email,display_name,role').eq('id', uid).single();
    if (pe) throw pe;
    const currentProfile = p as Profile;
    setProfile(currentProfile);
    const folder = currentProfile.role === 'gm' ? `GM/${uid}/datos` : `USUARIO/${currentProfile.email.toLowerCase()}/${uid}/datos`;

    // Cargar los recursos independientes en paralelo para evitar esperas de red acumuladas.
    const [fileResult, businessResult, passwordResult, adminResult] = await Promise.all([
      supabase().storage.from('mango-user-files').list(folder, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } }),
      supabase().from('businesses').select('*').order('updated_at', { ascending: false }),
      supabase().from('password_change_history').select('id,user_id,source,changed_at').eq('user_id', uid).order('changed_at', { ascending: false }).limit(30),
      currentProfile.role === 'gm'
        ? Promise.all([
            supabase().from('profiles').select('id,email,display_name,role').order('created_at', { ascending: false }),
            supabase().from('audit_logs').select('*').order('created_at', { ascending: false }).limit(1000)
          ])
        : Promise.resolve(null)
    ]);

    if (fileResult.error) throw fileResult.error;
    if (businessResult.error) throw businessResult.error;
    if (passwordResult.error) throw passwordResult.error;
    setFiles((fileResult.data ?? []).filter((file: any) => file.name && !file.name.startsWith('.')).map((file: any) => ({ ...file, name: file.name })) as StoredFile[]);
    setBusinesses((businessResult.data ?? []) as Business[]);
    setPasswordHistory((passwordResult.data ?? []) as PasswordChange[]);

    if (adminResult) {
      const [{ data: adminUsers, error: usersError }, { data: auditRows, error: auditError }] = adminResult;
      if (usersError) throw usersError;
      if (auditError) throw auditError;
      setUsers((adminUsers ?? []) as Profile[]);
      setAudit((auditRows ?? []) as Audit[]);
    } else {
      setUsers([]);
      setAudit([]);
    }
  }

  function navigateTab(next: WorkspaceTab) {
    if (next === tab) return;
    const nextHistory = [...tabHistory.slice(0, historyIndex + 1), next];
    setTabHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setTab(next);
  }
  function moveTabHistory(direction: -1 | 1) {
    const nextIndex = historyIndex + direction;
    if (nextIndex < 0 || nextIndex >= tabHistory.length) return;
    setHistoryIndex(nextIndex);
    setTab(tabHistory[nextIndex]);
  }



  function clearSwipeVisuals(session?: NonNullable<typeof swipeSession.current>) {
    const root = document.documentElement;
    delete root.dataset.tabSwipeActive;
    root.style.removeProperty('--mango-swipe-old-x');
    root.style.removeProperty('--mango-swipe-new-x');
    root.style.removeProperty('--mango-swipe-transition');
    if (session) {
      session.clone.remove();
      session.brand.remove();
      session.shell.removeAttribute('data-mango-swipe-new');
    }
  }

  function finishSwipe(commit: boolean) {
    const session = swipeSession.current;
    if (!session) return;
    const root = document.documentElement;
    root.style.setProperty('--mango-swipe-transition', '38ms linear');
    const oldX = commit
      ? (session.direction === 'forward' ? -session.width : session.width)
      : 0;
    const newX = commit
      ? 0
      : (session.direction === 'forward' ? session.width : -session.width);
    root.style.setProperty('--mango-swipe-old-x', oldX + 'px');
    root.style.setProperty('--mango-swipe-new-x', newX + 'px');
    session.brand.style.transition = 'transform 38ms linear, opacity 12ms linear';
    session.brand.style.transform = `translate3d(-50%,-50%,0) scale(${commit ? 1.28 : 0.88})`;
    // El logo se desvanece primero; la pestaña termina de entrar detrás de él.
    session.brand.style.opacity = '0';

    window.setTimeout(() => {
      if (commit) {
        const nextHistory = [...tabHistory.slice(0, historyIndex + 1), session.nextTab];
        setTabHistory(nextHistory);
        setHistoryIndex(nextHistory.length - 1);
      } else {
        setTab(session.originalTab);
      }
      clearSwipeVisuals(session);
      swipeSession.current = null;
    }, 55);
  }

  function handleSwipeStart(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === 'mouse' || swipeSession.current) return;
    const target = e.target as HTMLElement;
    // Los controles deslizantes necesitan el gesto completo para ajustar su valor, no para cambiar de pestaña.
    if (target.closest('.range-hit-area, input[type="range"]')) return;
    // Los contenedores con desplazamiento horizontal deben conservar el gesto para sí mismos.
    const horizontalScroller = target.closest('.table-wrap, .category-count-grid, .map-floating-categories, [data-horizontal-scroll]') as HTMLElement | null;
    if (horizontalScroller && horizontalScroller.scrollWidth > horizontalScroller.clientWidth + 4) return;
    const navButton = target.closest('.mobile-nav .nav-item') as HTMLElement | null;
    if (navButton) {
      navPointerActive.current = true;
      navPointerMoved.current = false;
      const destination = navButton.dataset.tab as WorkspaceTab | undefined;
      if (destination) navigateTab(destination);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Captura no disponible. */ }
      swipeStart.current = null;
      return;
    }
    if (target.closest('input, textarea, select, [contenteditable="true"], .leaflet-container, .maplibregl-map, .mapboxgl-map, [data-no-tab-swipe]')) return;
    const control = target.closest('button, a');
    if (control && !control.closest('.mobile-nav')) return;
    const pointer = e;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Captura no disponible en algunos navegadores. */ }
    swipeStart.current = { x: pointer.clientX, y: pointer.clientY, horizontal: false, lastX: pointer.clientX, lastTime: performance.now(), velocity: 0 };
    swipeDelta.current = 0;
  }

  function handleSwipeMove(e: PointerEvent<HTMLElement>) {
    if (navPointerActive.current) {
      const hit = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const button = hit?.closest('.mobile-nav .nav-item') as HTMLElement | null;
      if (button) {
        const destination = button.dataset.tab as WorkspaceTab | undefined;
        if (destination) {
          navPointerMoved.current = true;
          navigateTab(destination);
        }
      }
      return;
    }
    const start = swipeStart.current;
    if (!start) return;
    const pointer = e;
    const dx = pointer.clientX - start.x;
    const dy = pointer.clientY - start.y;
    const now = performance.now();
    const elapsed = Math.max(1, now - start.lastTime);
    start.velocity = (pointer.clientX - start.lastX) / elapsed;
    start.lastX = pointer.clientX;
    start.lastTime = now;

    if (!start.horizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.15) {
        swipeStart.current = null;
        return;
      }
      const currentIndex = swipeTabs.indexOf(tab);
      const nextIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1;
      if (nextIndex < 0 || nextIndex >= swipeTabs.length) {
        swipeStart.current = null;
        return;
      }

      const shell = e.currentTarget;
      const currentPanel = shell.querySelector('.main-panel') as HTMLElement | null;
      if (!currentPanel) {
        swipeStart.current = null;
        return;
      }
      const rect = currentPanel.getBoundingClientRect();
      const clone = currentPanel.cloneNode(true) as HTMLElement;
      clone.classList.add('mango-swipe-old-clone');
      clone.style.position = 'fixed';
      clone.style.top = rect.top + 'px';
      clone.style.left = rect.left + 'px';
      clone.style.width = rect.width + 'px';
      clone.style.height = rect.height + 'px';
      clone.style.margin = '0';
      clone.style.overflow = 'hidden';
      clone.style.pointerEvents = 'none';
      clone.style.zIndex = '10000';
      clone.style.viewTransitionName = 'none';
      clone.removeAttribute('data-mango-swipe-new');
      shell.appendChild(clone);

      const brand = document.createElement('div');
      brand.className = 'mango-swipe-brand';
      const mark = document.createElement('span');
      mark.className = 'mango-swipe-brand-mark';
      mark.textContent = 'M';
      const word = document.createElement('span');
      word.className = 'mango-swipe-brand-word';
      word.textContent = 'MANGO INTELLIGENCE';
      brand.append(mark, word);
      shell.appendChild(brand);

      start.horizontal = true;
      const nextTab = swipeTabs[nextIndex];
      const direction = dx < 0 ? 'forward' : 'backward';
      const width = rect.width || window.innerWidth || 390;
      shell.setAttribute('data-mango-swipe-new', 'true');
      const root = document.documentElement;
      root.dataset.tabSwipeActive = 'true';
      root.style.setProperty('--mango-swipe-transition', '0ms');
      root.style.setProperty('--mango-swipe-old-x', '0px');
      root.style.setProperty('--mango-swipe-new-x', (direction === 'forward' ? width : -width) + 'px');
      swipeSession.current = { originalTab: tab, nextTab, direction, width, clone, brand, shell };
      setTab(nextTab);
    }

    const session = swipeSession.current;
    if (!session) return;
    const offset = Math.max(-session.width, Math.min(session.width, dx));
    swipeDelta.current = offset;
    const root = document.documentElement;
    root.style.setProperty('--mango-swipe-old-x', offset + 'px');
    root.style.setProperty(
      '--mango-swipe-new-x',
      (offset + (session.direction === 'forward' ? session.width : -session.width)) + 'px'
    );
    const swipeProgress = Math.min(1, Math.abs(offset) / session.width);
    const brandScale = 0.88 + swipeProgress * 0.40;
    const fadeProgress = Math.max(0, Math.min(1, (swipeProgress - 0.48) / 0.27));
    session.brand.style.transform = `translate3d(-50%,-50%,0) scale(${brandScale})`;
    session.brand.style.opacity = String(0.92 * (1 - fadeProgress));
  }

  function handleSwipeEnd() {
    if (navPointerActive.current) {
      navPointerActive.current = false;
      if (navPointerMoved.current) window.setTimeout(() => { navPointerMoved.current = false; }, 0);
      return;
    }
    const start = swipeStart.current;
    swipeStart.current = null;
    const session = swipeSession.current;
    if (!session) return;
    const threshold = Math.max(44, session.width * 0.12);
    const expectedDirection = session.direction === 'forward' ? -1 : 1;
    const signedDistance = swipeDelta.current * expectedDirection;
    const passedDistance = signedDistance >= threshold;
    const passedVelocity = !!start
      && Math.abs(start.velocity) >= 0.5
      && Math.sign(start.velocity) === expectedDirection
      && signedDistance > 12;
    // Solo completar si el dedo terminó avanzando en el sentido de la pestaña destino.
    // Evita que un gesto que vuelve hacia atrás provoque un salto brusco al soltar.
    finishSwipe(passedDistance || passedVelocity);
    swipeDelta.current = 0;
  }

  function handleSwipeCancel() {
    navPointerActive.current = false;
    navPointerMoved.current = false;
    swipeStart.current = null;
    if (swipeSession.current) finishSwipe(false);
    swipeDelta.current = 0;
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    const normalizedEmail = email.trim().toLowerCase();
    try {
      if (authMode === 'signup') {
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        const { data, error: signUpError } = await supabase().auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (signUpError) {
          if (signUpError.message.toLowerCase().includes('already registered')) {
            setAuthMode('login');
            setError('Este correo ya tiene una cuenta. Iniciá sesión con la contraseña que elegiste anteriormente.');
            return;
          }
          throw signUpError;
        }
        if (!data.user) throw new Error('Supabase no devolvió los datos de la cuenta. Intentá nuevamente.');
        let activeUser = data.user;
        if (!data.session) {
          const { data: retryData, error: retryError } = await supabase().auth.signInWithPassword({ email: normalizedEmail, password });
          if (retryError || !retryData.session || !retryData.user) {
            throw new Error('La cuenta se creó, pero Supabase todavía exige confirmar el correo. Para que el acceso sea automático, el administrador debe desactivar Confirm email en Authentication → Sign In / Providers → Email.');
          }
          activeUser = retryData.user;
        }
        window.localStorage.setItem('mango.remember-session', 'true');
        welcomeSessionRef.current = activeUser.id;
        const welcomeStartedAt = Date.now();
        setWelcomeScreen(true);
        setUser(activeUser);
        await loadWorkspace(activeUser.id);
        await new Promise(resolve => window.setTimeout(resolve, Math.max(0, 1700 - (Date.now() - welcomeStartedAt))));
        setPassword('');
        setMessage('¡Registro exitoso! Tu sesión ya está iniciada. Bienvenido a Mango Intelligence.');
      } else {
        window.localStorage.setItem('mango.remember-session', rememberMe ? 'true' : 'false');
        if (rememberMe) window.localStorage.setItem('mango.remembered-email', normalizedEmail);
        else window.localStorage.removeItem('mango.remembered-email');
        const { data, error: signInError } = await supabase().auth.signInWithPassword({ email: normalizedEmail, password });
        if (signInError) throw signInError;
        if (!data.user || !data.session) throw new Error('No se pudo iniciar la sesión. Revisá tus datos e intentá nuevamente.');
        welcomeSessionRef.current = data.user.id;
        const welcomeStartedAt = Date.now();
        setWelcomeScreen(true);
        setUser(data.user);
        await loadWorkspace(data.user.id);
        await new Promise(resolve => window.setTimeout(resolve, Math.max(0, 1700 - (Date.now() - welcomeStartedAt))));
        setPassword('');
        setMessage('Sesión iniciada correctamente.');
      }
    } catch (e) {
      setError(errText(e));
    } finally {
      setWelcomeScreen(false);
      setBusy(false);
    }
  }

  function resetBusinessForm() {
    setBusinessName(''); setBusinessDescription(''); setRepresentativeName(''); setContactPhone('');
    setBusinessCategories([]); setBusinessAddress(''); setInterestedInApp(null); setEditing(null);
  }
  function toggleBusinessCategory(category: string) {
    setBusinessCategories(current => current.includes(category)
      ? current.filter(item => item !== category)
      : current.length < 2 ? [...current, category] : current);
  }
  async function saveBusiness(e: FormEvent) {
    e.preventDefault();
    if (!user || !businessName.trim()) return;
    if (businessCategories.length < 1 || businessCategories.length > 2) { setError('Seleccioná al menos una categoría y como máximo dos.'); return; }
    if (interestedInApp === null) { setError('Indicá si al comercio le interesa utilizar la aplicación.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const payload = {
        name: businessName.trim(),
        description: businessDescription.trim() || null,
        representative_name: representativeName.trim() || null,
        contact_phone: contactPhone.trim() || null,
        categories: businessCategories,
        address: businessAddress.trim() || null,
        interested_in_app: interestedInApp
      };
      const result = editing
        ? await supabase().from('businesses').update(payload).eq('id', editing)
        : await supabase().from('businesses').insert({ ...payload, owner_id: user.id });
      if (result.error) throw result.error;
      const wasEditing = Boolean(editing);
      resetBusinessForm();
      await loadWorkspace(user.id); setMessage(wasEditing ? (english?'Business updated.':'Negocio actualizado.') : (english?'Business added successfully.':'Negocio agregado correctamente.'));
    } catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  }

  function editBusiness(b: Business) {
    setEditing(b.id); setBusinessName(b.name); setBusinessDescription(b.description ?? '');
    setRepresentativeName(b.representative_name ?? ''); setContactPhone(b.contact_phone ?? '');
    setBusinessCategories(b.categories ?? []); setBusinessAddress(b.address ?? '');
    setInterestedInApp(b.interested_in_app); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function startBusinessNameEdit(b: Business) {
    setConfirmDeleteBusinessId(null);
    setEditingBusinessNameId(b.id);
    setBusinessNameDraft(b.name);
  }
  async function saveBusinessName(id: string) {
    if (!user || !businessNameDraft.trim()) { setError('El nombre del comercio no puede quedar vacío.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: updateError } = await supabase().from('businesses').update({ name: businessNameDraft.trim() }).eq('id', id);
      if (updateError) throw updateError;
      setEditingBusinessNameId(null); setBusinessNameDraft('');
      await loadWorkspace(user.id); setMessage(english?'Business name updated.':'Nombre del comercio actualizado.');
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  async function deleteBusiness(id: string) {
    if (!user) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: deleteError } = await supabase().from('businesses').update({ deleted_at: new Date().toISOString() }).eq('id', id).is('deleted_at', null);
      if (deleteError) throw deleteError;
      setConfirmDeleteBusinessId(null); setEditingBusinessNameId(null);
      await loadWorkspace(user.id); setMessage(english?'Business deleted successfully.':'Comercio eliminado correctamente.');
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  async function signOut() { await supabase().auth.signOut(); setUser(null); setProfile(null); setBusinesses([]); setFiles([]); setPasswordHistory([]); }
  async function recordPasswordChange(uid: string, source: 'account' | 'recovery') { const { error: insertError } = await supabase().from('password_change_history').insert({ user_id: uid, source }); if (insertError) throw insertError; const { data, error: readError } = await supabase().from('password_change_history').select('id,user_id,source,changed_at').eq('user_id', uid).order('changed_at', { ascending: false }).limit(30); if (readError) throw readError; setPasswordHistory((data ?? []) as PasswordChange[]); }
  async function changePassword(e: FormEvent) { e.preventDefault(); if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; } if (newPassword !== newPasswordRepeat) { setError('Las contraseñas no coinciden.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: updateError } = await supabase().auth.updateUser({ password: newPassword }); if (updateError) throw updateError; setNewPassword(''); setNewPasswordRepeat(''); try { await recordPasswordChange(user!.id, 'account'); setMessage('Contraseña actualizada correctamente.'); } catch { setMessage('La contraseña se actualizó, pero no pudimos guardar el registro en el historial.'); } } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function requestPasswordRecovery(e: FormEvent) { e.preventDefault(); const normalizedEmail = email.trim().toLowerCase(); if (!normalizedEmail) { setError('Ingresá tu correo electrónico.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: recoveryError } = await supabase().auth.resetPasswordForEmail(normalizedEmail, { redirectTo: 'https://mango-intelligence.vercel.app/' }); if (recoveryError) throw recoveryError; setMessage('Si el correo está registrado, recibirás un enlace único de recuperación. Abrilo una sola vez desde este dispositivo; Mango te permitirá definir una contraseña nueva.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function saveRecoveredPassword(e: FormEvent) { e.preventDefault(); if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; } if (newPassword !== newPasswordRepeat) { setError('Las contraseñas no coinciden.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: updateError } = await supabase().auth.updateUser({ password: newPassword }); if (updateError) throw updateError; const { data: { user: recoveredUser } } = await supabase().auth.getUser(); let historySaved = true; if (recoveredUser) { try { await recordPasswordChange(recoveredUser.id, 'recovery'); } catch { historySaved = false; } } setRecoveryMode(false); setNewPassword(''); setNewPasswordRepeat(''); setMessage(historySaved ? 'Contraseña actualizada. Ya podés ingresar a Mango Intelligence.' : 'La contraseña se actualizó, pero no pudimos guardar el registro en el historial.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function uploadFile(e: ChangeEvent<HTMLInputElement>) { const file = e.target.files?.[0]; if (!file || !user || !profile) return; setBusy(true); setError(''); setMessage(''); try { const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_'); const path = `${folder}/${Date.now()}-${safeName}`; const { error: upError } = await supabase().storage.from('mango-user-files').upload(path, file, { upsert: false }); if (upError) throw upError; const { error: auditError } = await supabase().from('audit_logs').insert({ actor_id: user.id, action: 'file_upload', entity_type: 'file', entity_id: path, details: { file_name: file.name } }); if (auditError) throw auditError; await loadWorkspace(user.id); setMessage('Archivo guardado en tu carpeta privada.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); e.target.value = ''; } }
  async function downloadFile(name: string) { if (!user || !profile) return; const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const { data, error: e } = await supabase().storage.from('mango-user-files').createSignedUrl(`${folder}/${name}`, 60); if (e) { setError(errText(e)); return; } if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer'); }
  async function removeFile(name: string) { if (!user || !profile || !window.confirm(tr('¿Eliminar este archivo?','Delete this file?'))) return; const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const { error: e } = await supabase().storage.from('mango-user-files').remove([`${folder}/${name}`]); if (e) { setError(errText(e)); return; } const { error: auditError } = await supabase().from('audit_logs').insert({ actor_id: user.id, action: 'file_delete', entity_type: 'file', entity_id: `${folder}/${name}`, details: { file_name: name } }); if (auditError) { setError(errText(auditError)); return; } await loadWorkspace(user.id); setMessage('Archivo eliminado.'); }
  async function refresh() { if (user) { setBusy(true); try { await loadWorkspace(user.id); } catch (e) { setError(errText(e)); } finally { setBusy(false); } } }
  async function performAppUpdate() {
    if (updateStatus === 'updating') return;
    if (!navigator.onLine) {
      setError(tr('Necesitás conexión a internet para descargar la actualización.','An internet connection is required to download the update.'));
      return;
    }
    setError('');
    setUpdateStatus('updating');
    try {
      const versionResponse = await fetch('/api/version', { cache: 'no-store' });
      if (!versionResponse.ok) throw new Error('No pudimos comprobar la nueva versión. Intentá nuevamente.');
      const latest = await versionResponse.json();
      if (typeof latest.version === 'string') setUpdateAvailable(latest.version !== APP_VERSION);

      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.update();
          if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          const installing = registration.installing;
          if (installing && installing.state !== 'activated' && installing.state !== 'redundant') {
            const worker = installing;
            await new Promise<void>(resolve => {
              const timeout = window.setTimeout(finish, 10000);
              function finish() {
                window.clearTimeout(timeout);
                worker.removeEventListener('statechange', onStateChange);
                resolve();
              }
              function onStateChange() {
                if (worker.state === 'activated' || worker.state === 'redundant') finish();
              }
              worker.addEventListener('statechange', onStateChange);
              onStateChange();
            });
          }
        }
      }

      try { window.sessionStorage.setItem('mango.update-finished', 'true'); } catch { /* El reinicio sigue siendo posible sin almacenamiento de sesión. */ }
      const refreshUrl = new URL(window.location.href);
      refreshUrl.searchParams.set('_mango_refresh', String(Date.now()));
      window.location.replace(refreshUrl.toString());
    } catch (e) {
      try { window.sessionStorage.removeItem('mango.update-finished'); } catch { /* Ignorar */ }
      setUpdateStatus(null);
      setError(errText(e));
    }
  }
  async function sendDatabaseExcel() {
    if (!user || !isGM) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { data: { session }, error: sessionError } = await supabase().auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) throw new Error('La sesión expiró. Volvé a iniciar sesión.');
      const response = await fetch('/api/send-database', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'No se pudo enviar el archivo Excel.');
      setMessage(english ? `Administrative export sent successfully. Records included: ${result.businessCount ?? 0}.` : `Exportación administrativa enviada correctamente. Registros incluidos: ${result.businessCount ?? 0}.`);
    } catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  }

  const filtered = useMemo(() => businesses.filter(b => `${b.name} ${b.representative_name ?? ''} ${b.contact_phone ?? ''} ${b.address ?? ''} ${(b.categories ?? []).join(' ')} ${b.description ?? ''}`.toLowerCase().includes(search.toLowerCase())), [businesses, search]);
  const activeBusinesses = businesses.filter(b => !b.deleted_at && b.interested_in_app === true);
  const categoryCounts = BUSINESS_CATEGORIES.map(category => ({ category, count: activeBusinesses.filter(b => (b.categories ?? []).includes(category)).length }));
  const interestedCount = activeBusinesses.length;
  const businessesInSelectedCategory = selectedCategory ? activeBusinesses.filter(b => (b.categories ?? []).includes(selectedCategory)) : [];
  const selectedBusiness = businesses.find(b => b.id === selectedBusinessId) ?? null;
  const isGM = profile?.role === 'gm';

  const swipeTabs: WorkspaceTab[] = isGM
    ? ['businesses', 'files', 'map', 'account', 'users']
    : ['businesses', 'files', 'map', 'account'];

  if (updateStatus) return <main className="mango-login-splash" aria-live="polite" aria-label={updateStatus === 'updating' ? tr('Actualización en proceso','Update in progress') : tr('Finalizado','Finished')}><div className="mango-login-splash-aura"/><section className="mango-login-splash-content"><Brand/><p>{updateStatus === 'updating' ? tr('Actualización en proceso','Update in progress') : tr('Finalizado','Finished')}</p></section><small className="mango-splash-version">{tr("Versión","Version")} {APP_VERSION}</small></main>;
  if (welcomeScreen) return <main className="mango-login-splash" aria-label={tr('Bienvenido a Mango Intelligence','Welcome to Mango Intelligence')}><div className="mango-login-splash-aura"/><section className="mango-login-splash-content"><Brand/><p>{tr("BIENVENIDO A MANGO", "WELCOME TO MANGO")}</p></section><small className="mango-splash-version">{tr("Versión","Version")} {APP_VERSION}</small></main>;
    if (loading) return <main className="center"><div className="loader"/><p>{tr("Cargando Mango Intelligence…", "Loading Mango Intelligence…")}</p></main>;
  if (recoveryMode) return <main className="auth-shell"><section className="auth-card"><Brand/><p className="eyebrow">{tr("ACCOUNT RECOVERY", "ACCOUNT RECOVERY")}</p><h1>{tr("Crear contraseña nueva", "Create a new password")}</h1><p className="muted">{tr("Ingresá y confirmá tu nueva contraseña para recuperar el acceso.", "Enter and confirm your new password to recover access.")}</p><form onSubmit={saveRecoveredPassword} className="stack"><label>{tr("Nueva contraseña", "New password")}<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder={tr("Mínimo 8 caracteres","At least 8 characters")} required/></label><label>{tr("Repetir contraseña", "Repeat password")}<input type="password" value={newPasswordRepeat} onChange={e=>setNewPasswordRepeat(e.target.value)} minLength={8} autoComplete="new-password" required/></label><button className="primary" disabled={busy}>{busy?tr('Guardando…','Saving…'):tr("ACTUALIZAR CONTRASEÑA","UPDATE PASSWORD")}</button></form>{error&&<p className="alert error">{tr(error)}</p>}{message&&<p className="alert success">{tr(message)}</p>}</section></main>;

  if (!user) return <main className="auth-shell"><section className="auth-card"><p className="eyebrow">{tr("INTELLIGENCE PLATFORM", "INTELLIGENCE PLATFORM")}</p><h1>{authMode === 'login' ? tr("Bienvenido de nuevo","Welcome back") : authMode === 'signup' ? tr("Crear cuenta","Create account") : tr("Recuperar contraseña","Recover password")}</h1><p className="muted">{authMode === 'forgot' ? tr("Te enviaremos un enlace de acceso único, válido una sola vez, para que puedas crear una contraseña definitiva.","We'll send you a one-time access link so you can create a permanent password.") : tr("Tu centro de control para gestionar y analizar negocios.","Your control center to manage and analyze businesses.")}</p>
    {authMode === 'forgot' ? <form onSubmit={requestPasswordRecovery} className="stack"><label>{tr("Correo electrónico", "Email address")}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder={tr("nombre@empresa.com","name@company.com")} required/></label><button className="primary" disabled={busy}>{busy?tr("Enviando…","Sending…"):tr("ENVIAR ENLACE ÚNICO","SEND ONE-TIME LINK")}</button></form> : <form onSubmit={handleAuth} className="stack">
      {authMode === 'signup' && <label>{tr("Nombre y apellido", "Full name")}<input value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name" placeholder={tr('Cómo te llamás','Your name')} required/></label>}
      <label>{tr("Correo electrónico", "Email address")}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder={tr("nombre@empresa.com","name@company.com")} required/></label>
      <label>{tr("Contraseña", "Password")}<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={authMode==='login'?'current-password':'new-password'} minLength={8} placeholder={tr("Mínimo 8 caracteres","At least 8 characters")} required/></label>
      {authMode === 'login' && <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={e=>setRememberMe(e.target.checked)}/>{tr("Recordar usuario", "Remember me")}</label>}
      <button className="primary" disabled={busy}>{busy?tr("Procesando…","Processing…"):authMode==='login'?tr("Ingresar","Sign in"):tr("Crear cuenta","Create account")}</button>
    </form>}
    {error && <p className="alert error">{tr(error)}</p>}{message && <p className="alert success" >{tr(message)}</p>}
    <div className="auth-links">{authMode==='login'?<><button onClick={()=>{setAuthMode('signup');setError('');setMessage('')}}>{tr("Crear una cuenta", "Create an account")}</button><button onClick={()=>{setAuthMode('forgot');setError('');setMessage('')}}>{tr("Olvidé mi contraseña", "Forgot password")}</button></>:<button onClick={()=>{setAuthMode('login');setError('');setMessage('')}}>{tr("Volver a ingresar", "Back to sign in")}</button>}</div>
    <p className="fine">{tr("Acceso protegido · Recuperación disponible por correo electrónico.", "Protected access · Email recovery available.")}</p>
  </section></main>;

  return <main className="app-shell" onPointerDown={handleAppPointerDown} onPointerMove={handleAppPointerMove} onPointerUp={handleAppPointerUp} onPointerCancel={handleAppPointerCancel}><div className={`mango-connection-indicator ${isOnline ? "online" : "offline"} ${isOnline && !showOnlineStatus ? "is-hidden" : ""}`} role="status" aria-live="polite"><span className="mango-connection-dot"/>{isOnline ? tr("En línea", "Online") : tr("Sin conexión", "Offline")}</div><aside className="sidebar"><Brand/><div className="workspace-label">{tr("WORKSPACE", "WORKSPACE")}</div><nav className="mobile-nav" aria-label="Secciones de Mango Intelligence"><button className={`nav-item ${tab==='businesses'?'active':''}`} data-tab="businesses" onClick={()=>{if(navPointerMoved.current){navPointerMoved.current=false;return;}navigateTab('businesses')}}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.2" y="3.2" width="7.4" height="7.4" rx="2.2"/><rect x="13.4" y="3.2" width="7.4" height="7.4" rx="2.2"/><rect x="3.2" y="13.4" width="7.4" height="7.4" rx="2.2"/><rect x="13.4" y="13.4" width="7.4" height="7.4" rx="2.2"/><circle cx="6.9" cy="6.9" r=".9" fill="currentColor" stroke="none"/></svg></span> {tr('Negocios','Businesses')}</button><button className={`nav-item ${tab==='files'?'active':''}`} data-tab="files" onClick={()=>{if(navPointerMoved.current){navPointerMoved.current=false;return;}navigateTab('files')}}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.5 3.5h7.2l4 4v13h-11.2z"/><path d="M13.5 3.5v4.2h4.2M9.2 12h5.8M9.2 15.8h5.8"/><path d="M9.2 19.2h3.4" opacity=".55"/></svg></span> {tr('Archivos','Files')}</button><button className={`nav-item map-nav-item ${tab==='map'?'active':''}`} data-tab="map" onClick={()=>{if(navPointerMoved.current){navPointerMoved.current=false;return;}navigateTab('map')}} aria-label={tr("Mapa de comercios","Business map")} title={tr("Mapa de comercios","Business map")}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m3.2 6.2 5.6-2.5 6.1 2.5 5.9-2.8v14.4l-5.9 2.8-6.1-2.5-5.6 2.5z"/><path d="M8.8 3.9v14.5M14.9 6.2v14.4"/><path d="M15.9 9.2c0-1.2.9-2.1 2.1-2.1s2.1.9 2.1 2.1c0 1.6-2.1 3.8-2.1 3.8s-2.1-2.2-2.1-3.8z" fill="currentColor" fillOpacity=".16"/></svg></span> {tr('Mapa','Map')}</button><button className={`nav-item ${tab==='users'?'active':''}`} data-tab="users" onClick={()=>{if(navPointerMoved.current){navPointerMoved.current=false;return;}navigateTab('users')}}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.1"/><circle cx="17.1" cy="9" r="2.4"/><path d="M3.2 19.5v-1.2a5.8 5.8 0 0 1 11.6 0v1.2z"/><path d="M15 15.2a4.4 4.4 0 0 1 5.8 4.2" strokeLinecap="round"/><path d="M6.8 8a2.2 2.2 0 0 0 4.4 0" opacity=".35"/></svg></span> {tr('Usuarios','Users')}</button><button className={`nav-item ${tab==='account'?'active':''}`} data-tab="account" onClick={()=>{if(navPointerMoved.current){navPointerMoved.current=false;return;}navigateTab('account')}}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.1 14 4l2.1-.8 1.4 1.8 2.2.5.2 2.3 1.5 1.7-1 2.1.4 2.2-2 1.1-.9 2.1-2.3-.1L12 19l-1.8-1.1-2.3.1-.9-2.1-2-1.1.4-2.2-1-2.1 1.5-1.7.2-2.3 2.2-.5 1.4-1.8L12 3.1z"/><circle cx="12" cy="11.5" r="3.1"/><path d="M12 2v1.1M21.5 11.5h-1.2M3.7 11.5H2.5" opacity=".55"/></svg></span> {tr('Configuración','Settings')}</button>{isGM&&<></>}</nav><div className="sidebar-bottom"><div className="avatar">{(profile?.display_name||user.email||'M').slice(0,1).toUpperCase()}</div><div className="account"><strong>{profile?.display_name||user.email}</strong><small>{isGM?tr('Administrador GM','GM Administrator'):tr('Usuario','User')}</small></div></div></aside>
    {isGM && !hiddenFloatingIcons.includes('support') && <SupportEnvelope userId={user.id} language={language}/>}
    {floatingDrag && <div className={'floating-dismiss-zone' + (floatingDrag.active ? ' active' : '')} aria-hidden="true"><span>×</span></div>}<section className={`main-panel tab-swipe-surface ${tab==='map' ? 'map-main-panel' : ''}`} style={{ viewTransitionName: 'mango-tab', zoom: fontScale / 100 }}><header className="topbar"><div><p className="eyebrow">MANGO INTELLIGENCE / {tab==='businesses'?tr("GESTIÓN","BUSINESS"):tab==='users'?tr("ADMINISTRACIÓN","ADMINISTRATION"):tab==='activity'?tr("CONTROL","CONTROL"):tab==='files'?tr("ARCHIVOS","FILES"):tab==='map'?tr("MAPA","MAP"):tr("CUENTA","ACCOUNT")}</p><h1>{tab==='businesses'?tr("Panel de negocios","Business dashboard"):tab==='users'?tr("Administración de usuarios","User administration"):tab==='activity'?tr("Registro de actividad","Activity log"):tab==='files'?tr("Archivos privados","Private files"):tab==='map'?tr("Mapa de comercios","Business map"):tr("Mi cuenta","My account")}</h1></div><div className="top-actions"><div className="history-controls"><button className="secondary small" onClick={()=>moveTabHistory(-1)} disabled={historyIndex===0} aria-label={tr("Volver a la pestaña anterior","Go to previous tab")} title={tr("Pestaña anterior","Previous tab")}>{tr("← Anterior", "← Previous")}</button><button className="secondary small" onClick={()=>moveTabHistory(1)} disabled={historyIndex>=tabHistory.length-1} aria-label={tr("Ir a la pestaña siguiente","Go to next tab")} title={tr("Pestaña siguiente","Next tab")}>{tr("Siguiente →", "Next →")}</button></div><span className={`role-pill ${isGM?'gm':''}`}>{isGM?'GM ACCESS':'STANDARD'}</span><button className={updateAvailable ? "secondary small update-available" : "secondary small"} onClick={()=>void performAppUpdate()} disabled={updateStatus === 'updating' || busy}>{tr("Actualizar", "Refresh")}</button></div></header>
      {error&&<p className="alert error" >{tr(error)}</p>}{message&&<p className="alert success">{tr(message)}</p>}
      {tab==='map'&&<MapPanel businesses={activeBusinesses} onRefresh={refresh} userId={user.id} isGM={isGM} language={language}/>}
      
       {tab==='businesses'&&<><div className="category-stats"><div className="category-stats-heading"><p className="eyebrow">{tr("ESTADÍSTICAS POR RUBRO", "STATISTICS BY CATEGORY")}</p><span>{tr("Un comercio puede contar en hasta dos rubros", "A business can belong to up to two categories")}</span></div><div className="category-count-grid">{categoryCounts.map(item=><button type="button" className={`category-count category-count-button ${selectedCategory===item.category?'selected':''}`} key={item.category} onClick={()=>{setSelectedCategory(current=>current===item.category?null:item.category);setSelectedBusinessId(null)}} aria-expanded={selectedCategory===item.category}><span>{categoryLabel(item.category)}</span><strong>{item.count}</strong><small>{tr("Ver comercios activos", "View active businesses")}</small></button>)}</div></div><div className="business-tools-grid"><button type="button" className="business-tool-card" onClick={()=>setShowQuestionnaires(v=>!v)} aria-expanded={showQuestionnaires}><span className="business-tool-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><rect x="6" y="5" width="20" height="22" rx="5"/><path d="M11 11h10M11 16h10M11 21h6"/><path d="M22 5v5h4" opacity=".55"/></svg></span><span><strong>{tr("Cuestionarios", "Questionnaires")}</strong><small>{tr("Crear, compartir y revisar respuestas", "Create, share and review responses")}</small></span><span className="business-tool-arrow">{showQuestionnaires?'−':'＋'}</span></button><button type="button" className="business-tool-card" onClick={()=>router.push('/businesses/new')}><span className="business-tool-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="10.5"/><path d="M16 10.5v11M10.5 16h11" strokeLinecap="round"/><path d="M23.5 8.5 25 7" strokeLinecap="round" opacity=".55"/></svg></span><span><strong>{tr("Agregar un negocio", "Add a business")}</strong><small>{tr("Registrar un nuevo comercio", "Register a new business")}</small></span><span className="business-tool-arrow">›</span></button></div>{showQuestionnaires&&<section className="questionnaires-hub-card is-open"><QuestionnairesPanel userId={user.id} displayName={profile?.display_name||user.email||''} isGM={isGM} language={language}/></section>}<div className="stats-grid"><div className="stat-card"><span>{tr("Comercios registrados", "Registered businesses")}</span><strong>{businesses.length}</strong><small>{isGM?tr("Base global","Global database"):tr("Tus comercios","Your businesses")}</small></div><div className="stat-card"><span>{tr("Interesados en la app", "Interested in the app")}</span><strong>{interestedCount}</strong><small>{tr("Manifestaron interés", "Expressed interest")}</small></div><div className="stat-card"><span>{tr("Sin interés / pendiente", "Not interested / pending")}</span><strong>{businesses.filter(b => !b.deleted_at && (b.interested_in_app === false || b.interested_in_app === null)).length}</strong><small>{tr("Seguimiento comercial", "Business follow-up")}</small></div></div>
        {selectedCategory&&<section className="panel active-category-panel"><div className="panel-heading"><div><p className="eyebrow">{tr("COMERCIOS ACTIVOS", "ACTIVE BUSINESSES")}</p><h2>{selectedCategory ? categoryLabel(selectedCategory) : ''}</h2></div><span className="count">{businessesInSelectedCategory.length}</span></div>{businessesInSelectedCategory.length===0?<p className="muted">{tr("Todavía no hay comercios interesados en usar Mango dentro de este rubro.", "There are no businesses interested in using Mango in this category yet.")}</p>:<div className="active-business-list">{businessesInSelectedCategory.map(b=><button type="button" className={`active-business-item ${selectedBusinessId===b.id?'selected':''}`} key={b.id} onClick={()=>setSelectedBusinessId(b.id)}><span className="business-icon">{b.name.slice(0,1).toUpperCase()}</span><span><strong>{b.name}</strong><small>{(b.categories??[]).map(categoryLabel).join(' · ')}</small></span><span className="active-label">{tr("Activo", "Active")}</span></button>)}</div>}{selectedBusiness&&businessesInSelectedCategory.some(b=>b.id===selectedBusiness.id)&&<div className="business-detail-card"><div className="panel-heading"><div><p className="eyebrow">{tr("FICHA TÉCNICA DEL COMERCIO", "BUSINESS DETAILS")}</p><h2>{selectedBusiness.name}</h2></div><button className="secondary small" onClick={()=>setSelectedBusinessId(null)}>{tr("Cerrar", "Close")}</button></div><div className="business-detail-grid"><div><small>{tr("Representante", "Representative")}</small><strong>{selectedBusiness.representative_name||tr("No informado","Not provided")}</strong></div><div><small>{tr("Teléfono de contacto", "Contact phone")}</small><strong>{selectedBusiness.contact_phone||tr("No informado","Not provided")}</strong></div><div><small>{tr("Rubros", "Categories")}</small><strong>{(selectedBusiness.categories??[]).map(categoryLabel).join(' · ')||tr("No informado","Not provided")}</strong></div><div><small>{tr("Dirección", "Address")}</small><strong>{selectedBusiness.address||tr("No informada","Not provided")}</strong></div><div><small>{tr("Interés en usar Mango", "Interest in using Mango")}</small><strong className="active-label">{tr("Sí · Comercio activo", "Yes · Active business")}</strong></div><div><small>{tr("Fecha de registro", "Registration date")}</small><strong>{new Date(selectedBusiness.created_at).toLocaleDateString(english?'en-US':'es-AR')}</strong></div><div><small>{tr("Última actualización", "Last updated")}</small><strong>{new Date(selectedBusiness.updated_at).toLocaleDateString(english?'en-US':'es-AR')}</strong></div><div><small>{tr("Observaciones", "Notes")}</small><strong>{selectedBusiness.description||tr('Sin observaciones','No notes')}</strong></div></div></div>}</section>}
        <div className="content-grid"><section className="panel list-panel"><div className="panel-heading"><div><p className="eyebrow">{tr("HISTORIAL DE LOCALES", "BUSINESS HISTORY")}</p><h2>{tr("Todos los comercios registrados", "All registered businesses")}</h2></div><span className="count">{filtered.length}</span></div><input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={tr("Buscar negocio…","Search businesses…")}/>{filtered.length===0?<div className="empty"><span>◇</span><strong>{search?tr("Sin resultados","No results"):tr("Todavía no hay negocios","No businesses yet")}</strong><p>{search?tr("Probá con otro término.","Try another search term."):tr("Agregá el primer negocio para comenzar.","Add the first business to get started.")}</p></div>:<div className="business-list">{filtered.map(b=><article className="business-row" key={b.id}><div className="business-icon">{b.name.slice(0,1).toUpperCase()}</div><div className="business-info">{editingBusinessNameId===b.id?<div className="business-name-edit"><input aria-label={tr("Nombre del comercio","Business name")} value={businessNameDraft} onChange={e=>setBusinessNameDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void saveBusinessName(b.id);if(e.key==='Escape'){setEditingBusinessNameId(null);setBusinessNameDraft('')}}}/><button className="save-name-button" onClick={()=>void saveBusinessName(b.id)} disabled={busy||!businessNameDraft.trim()}>{tr("Guardar", "Save")}</button><button className="cancel-name-button" onClick={()=>{setEditingBusinessNameId(null);setBusinessNameDraft('')}} disabled={busy}>{tr("Cancelar", "Cancel")}</button></div>:<strong>{b.name}</strong>}<p>{b.representative_name||tr("Representante sin cargar","Representative not provided")}{b.contact_phone?' · '+b.contact_phone:''}</p><div className="business-tags">{(b.categories??[]).map(category=><span key={category}>{categoryLabel(category)}</span>)}<span className={b.interested_in_app===true?'interest-yes':b.interested_in_app===false?'interest-no':'interest-pending'}>{b.interested_in_app===true?tr("Interesado en la app","Interested in the app"):b.interested_in_app===false?tr("No interesado","Not interested"):tr("Interés pendiente","Interest pending")}</span></div><small>{b.address||tr("Dirección pendiente","Address pending")} · {isGM?tr('Propietario:','Owner:')+' '+b.owner_id.slice(0,8):tr('Actualizado','Updated')+' '+new Date(b.updated_at).toLocaleDateString(english?'en-US':'es-AR')}</small>{confirmDeleteBusinessId===b.id&&<div className="delete-confirm"><span>{tr("¿Desea confirmar la eliminación?", "Are you sure you want to delete this?")}</span><button onClick={()=>void deleteBusiness(b.id)} disabled={busy}>{tr("Sí", "Yes")}</button><button onClick={()=>setConfirmDeleteBusinessId(null)} disabled={busy}>{tr("No", "No")}</button></div>}</div><div className="row-actions">{b.deleted_at?<span className="deleted-business-label">{tr("Eliminado", "Deleted")}</span>:<><button onClick={()=>startBusinessNameEdit(b)} title={tr("Editar nombre","Edit name")} aria-label={tr("Editar nombre","Edit name")}>✎</button><button className="delete-business-trigger" onClick={()=>{setEditingBusinessNameId(null);setConfirmDeleteBusinessId(current=>current===b.id?null:b.id)}} title={tr("Eliminar comercio","Delete business")} aria-label={tr("Eliminar comercio","Delete business")}>×</button></>}</div></article>)}</div>}</section></div></>}
      {tab==='users'&&isGM&&<section className="panel"><div className="panel-heading"><div><p className="eyebrow">{tr("ACCESS CONTROL", "ACCESS CONTROL")}</p><h2>{tr("Usuarios registrados", "Registered users")}</h2></div><span className="count">{users.length}</span></div><p className="muted">{tr("Los roles se administran desde la base de datos; no se pueden elevar permisos desde esta pantalla.", "Roles are managed in the database; permissions cannot be elevated from this screen.")}</p><div className="table-wrap"><table><thead><tr><th>{tr("Usuario", "User")}</th><th>{tr("Correo", "Email")}</th><th>{tr("Rol", "Role")}</th><th>{tr("ID", "ID")}</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.display_name||'—'}</td><td>{u.email}</td><td><span className={`role-pill ${u.role==='gm'?'gm':''}`}>{u.role==='gm'?'GM':'STANDARD'}</span></td><td className="mono">{u.id.slice(0,8)}…</td></tr>)}</tbody></table></div></section>}
      {tab==='files'&&<section className="panel"><div className="panel-heading"><div><p className="eyebrow">{tr("PRIVATE STORAGE", "PRIVATE STORAGE")}</p><h2>{tr("Mis archivos", "My files")}</h2></div><span className="count">{files.length}</span></div><p className="muted">{tr("Los archivos se guardan en una carpeta privada vinculada a tu usuario. Nadie más puede verlos; GM tiene permisos administrativos.","Files are stored in a private folder linked to your account. No one else can view them; GM has administrative access.")}</p><label className="upload-control">{tr("Subir archivo", "Upload file")}<input type="file" onChange={uploadFile} disabled={busy}/></label>{files.length===0?<div className="empty"><strong>{tr("Tu carpeta está vacía", "Your folder is empty")}</strong><p>{tr("Los archivos que cargues aparecerán acá.", "Files you upload will appear here.")}</p></div>:<div className="business-list">{files.map(f=><article className="business-row" key={f.id}><div className="business-icon">↧</div><div className="business-info"><strong>{f.name}</strong><p>{f.metadata?.size ? `${(f.metadata.size/1024).toFixed(1)} KB` : tr("Archivo guardado","File saved")}</p></div><div className="row-actions"><button onClick={()=>void downloadFile(f.name)} title={tr("Descargar","Download")}>↓</button><button onClick={()=>void removeFile(f.name)} title={tr("Eliminar","Delete")}>⌫</button></div></article>)}</div>}<div className="password-history audit-in-files"><div className="panel-heading"><div><p className="eyebrow">{tr("CONTROL Y SEGURIDAD", "CONTROL & SECURITY")}</p><h2>{tr("Auditoría · Historial de actividad", "Audit · Activity history")}</h2></div><span className="count">{audit.length}</span></div>{audit.length===0?<div className="empty"><strong>{tr("Sin actividad registrada", "No activity recorded")}</strong><p>{tr("Los cambios en negocios y archivos aparecerán aquí.", "Changes to businesses and files will appear here.")}</p></div>:<div className="table-wrap"><table><thead><tr><th>{tr("Fecha", "Date")}</th><th>{tr("Acción", "Action")}</th><th>{tr("Entidad", "Entity")}</th><th>{tr("Actor", "Actor")}</th></tr></thead><tbody>{audit.map(a=><tr key={a.id}><td>{new Date(a.created_at).toLocaleString(english?'en-US':'es-AR')}</td><td>{auditActionLabel(a.action, language)}</td><td><strong>{a.details?.name ? String(a.details.name) : a.entity_type==='account'?tr("Cuenta de usuario","User account"):a.entity_type}</strong><small className="audit-detail">{auditDescription(a, language)}</small></td><td>{users.find(u=>u.id===a.actor_id)?.display_name||users.find(u=>u.id===a.actor_id)?.email||tr("Sistema","System")}</td></tr>)}</tbody></table></div>}</div></section>}
       {tab==='account'&&<section className="panel account-settings-panel"><label className="settings-help-card"><span className="settings-help-icon" aria-hidden="true">?</span><span><strong>{tr('AYUDA','HELP')}</strong><small>{tr('Escribí “Ayuda” para abrir el asistente en esta pestaña.','Type “Help” to open the assistant in this tab.')}</small><input type="text" aria-label={tr('Escribí Ayuda','Type Help')} placeholder={tr('Escribí Ayuda…','Type Help…')} onChange={e=>{const value=e.currentTarget.value.trim().toLocaleLowerCase();if(value==='ayuda'||value==='help'){e.currentTarget.value='';window.dispatchEvent(new Event('mango:open-assistant'));}}}/></span></label><MangoAssistant language={language}/><div className="panel-heading"><div><p className="eyebrow">{tr("PREFERENCIAS DE APARIENCIA", "APPEARANCE PREFERENCES")}</p><h2>{tr("Tema de la aplicación", "App theme")}</h2></div></div><p className="muted">{tr("Elegí el aspecto de Mango Intelligence. Los tonos naranjas de la marca se mantienen en ambos temas.", "Choose the appearance of Mango Intelligence. The brand's orange tones remain in both themes.")}</p><div className="language-choice-group"><h3>{tr('Idioma','Language')}</h3><div className="theme-selector language-selector" role="group" aria-label={tr('Idioma','Language')}><button type="button" className={`theme-option ${language==='es'?'selected':''}`} aria-pressed={language==='es'} onClick={()=>setLanguage('es')}><span><strong>Español</strong></span></button><button type="button" className={`theme-option ${language==='en'?'selected':''}`} aria-pressed={language==='en'} onClick={()=>setLanguage('en')}><span><strong>English</strong></span></button></div></div><div className="language-choice-group theme-choice-group"><h3>{tr('Tono','Tone')}</h3><div className="theme-selector theme-mode-selector" role="group" aria-label={tr("Tono", "Tone")}><button type="button" className={`theme-option ${theme==='dark'?'selected':''}`} onClick={()=>setTheme('dark')} aria-pressed={theme==='dark'}><span className="theme-preview dark-preview" aria-hidden="true">◐</span><span><strong>{tr("Oscuro", "Dark")}</strong><small>{tr("Fondo oscuro", "Dark background")}</small></span></button><button type="button" className={`theme-option ${theme==='light'?'selected':''}`} onClick={()=>setTheme('light')} aria-pressed={theme==='light'}><span className="theme-preview light-preview" aria-hidden="true">☼</span><span><strong>{tr("Claro", "Light")}</strong><small>{tr("Fondo claro", "Light background")}</small></span></button></div></div><div className="interface-settings"><div className="panel-heading"><div><p className="eyebrow">{tr('ACCESIBILIDAD','ACCESSIBILITY')}</p><h2>{tr('Configuración de interfaz','Interface settings')}</h2></div><strong className="font-scale-value">{fontScale}%</strong></div><label className="font-scale-control" htmlFor="mango-font-scale"><span><strong>{tr('Aumento de fuente','Font size')}</strong><small>{tr("Modifica el tamaño de los textos sin cambiar los botones principales ni la navegación.", "Changes text size without changing main buttons or navigation.")}</small></span><div className="range-hit-area" onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.dataset.rangeActive='true';document.documentElement.dataset.rangeDragging='true';try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}updateRangeFromPointer(e)}} onPointerMove={e=>{if(e.currentTarget.dataset.rangeActive==='true'){e.preventDefault();e.stopPropagation();updateRangeFromPointer(e)}}} onPointerUp={e=>{e.stopPropagation();delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}} onPointerCancel={e=>{e.stopPropagation();delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}} onLostPointerCapture={e=>{delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}}><input id="mango-font-scale" type="range" min="85" max="125" step="5" value={fontScale} onChange={e=>setFontScale(Number(e.target.value))}/></div><span className="font-scale-ends"><small>{tr("Más pequeño", "Smaller")}</small><small>{tr("Más grande", "Larger")}</small></span></label><div className="font-preview" style={{fontSize:"14px"}}>{tr("Vista previa: Mango Intelligence", "Preview: Mango Intelligence")}</div><label className="font-scale-control brightness-setting-control" htmlFor="mango-dark-brightness"><span><strong>{tr('Brillo','Brightness')}</strong><small>{tr("Ajustá la luminosidad del fondo en ambos temas.", "Adjust background brightness in both themes.")}</small></span><div className="range-hit-area" onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.dataset.rangeActive='true';document.documentElement.dataset.rangeDragging='true';try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}updateRangeFromPointer(e)}} onPointerMove={e=>{if(e.currentTarget.dataset.rangeActive==='true'){e.preventDefault();e.stopPropagation();updateRangeFromPointer(e)}}} onPointerUp={e=>{e.stopPropagation();delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}} onPointerCancel={e=>{e.stopPropagation();delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}} onLostPointerCapture={e=>{delete e.currentTarget.dataset.rangeActive;delete document.documentElement.dataset.rangeDragging}}><input id="mango-dark-brightness" type="range" min="0" max="100" step="5" value={darkBrightness} onChange={e=>setDarkBrightness(Number(e.target.value))}/></div></label><label className="mango-toggle"><input type="checkbox" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/><span><strong>{tr('Reducir animaciones','Reduce animations')}</strong><small>{tr("Menos movimiento en transiciones y elementos de la interfaz.", "Less movement in transitions and interface elements.")}</small></span></label></div>{isGM&&<div className="business-create-card database-export-card"><div><p className="eyebrow">{tr("EXPORTACIÓN ADMINISTRATIVA", "ADMINISTRATIVE EXPORT")}</p><h2>{tr("Enviar base de datos", "Send database")}</h2></div><button type="button" className="primary create-business-button" onClick={()=>void sendDatabaseExcel()} disabled={busy}>{busy?tr("Enviando…","Sending…"):'Enviar'}</button></div>}<div className="panel-heading account-security-heading"><div><h2>{tr("Cambiar contraseña", "Change password")}</h2></div></div><p className="muted">{tr("Podés cambiar tu contraseña desde tu cuenta o recuperar el acceso mediante el enlace enviado a tu correo electrónico.","You can change your password from your account or recover access using the link sent to your email.")}</p><form onSubmit={changePassword} className="stack"><label>{tr("Nueva contraseña", "New password")}<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder={tr("Mínimo 8 caracteres","At least 8 characters")} required/></label><label>{tr("Repetir nueva contraseña", "Repeat new password")}<input type="password" value={newPasswordRepeat} onChange={e=>setNewPasswordRepeat(e.target.value)} minLength={8} autoComplete="new-password" required/></label><button className="primary" disabled={busy}>{busy?tr('Guardando…','Saving…'):tr("ACTUALIZAR CONTRASEÑA","UPDATE PASSWORD")}</button></form><div className="password-history"><div className="panel-heading"><div><p className="eyebrow">{tr('SECURITY HISTORY','SECURITY HISTORY')}</p><h2>{tr("Historial de cambios de contraseña", "Password change history")}</h2></div><span className="count">{passwordHistory.length}</span></div>{passwordHistory.length===0?<p className="muted">{tr("Todavía no hay cambios de contraseña registrados.", "No password changes have been recorded yet.")}</p>:<div className="table-wrap"><table><thead><tr><th>{tr("Fecha y hora", "Date and time")}</th><th>{tr("Motivo", "Reason")}</th></tr></thead><tbody>{passwordHistory.map(item=><tr key={item.id}><td>{new Date(item.changed_at).toLocaleString(english?'en-US':'es-AR')}</td><td>{item.source==='recovery'?tr("Recuperación de cuenta","Account recovery"):tr("Cambio desde Mi cuenta","Changed from My Account")}</td></tr>)}</tbody></table></div>}</div>{!isGM && <SupportPanel userId={user.id} isGM={false} language={language}/>}<div className="account-logout"><button type="button" className="secondary account-logout-button" onClick={signOut}>{tr("Cerrar sesión", "Sign out")}</button></div></section>}
      <footer className="footer"><span>© {new Date().getFullYear()} Mango Intelligence</span><span>{tr("Secure workspace · Supabase", "Secure workspace · Supabase")}</span><span>{tr("Versión", "Version")} {APP_VERSION}</span></footer>
    </section></main>;
}

type SupportLine = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };
type SupportThread = { id: string; user_id: string; topic: 'Soporte' | 'Colaboración'; status: 'open' | 'closed'; created_at: string; userLabel?: string; subject?: string };


function SupportEnvelope({ userId, language }: { userId: string; language: 'es'|'en' }) {
  const english = language === 'en';
  const tr = (es: string, en?: string) => translateAppText(language, es, en);
  const [open, setOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { count } = await supabase().from('support_conversations').select('id',{count:'exact',head:true}).eq('status','open');
      if(active) setOpenCount(count ?? 0);
    };
    void load();
    const channel = supabase().channel('mango-support-envelope-'+userId)
      .on('postgres_changes',{event:'*',schema:'public',table:'support_conversations'},()=>{void load();})
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages'},()=>{void load();})
      .subscribe();
    return () => { active=false; void supabase().removeChannel(channel); };
  },[userId]);
  return <>
    <button type="button" className="gm-support-envelope" data-dismiss-icon="support" aria-label={openCount ? `${tr('Abrir consultas de soporte','Open support requests')}, ${openCount} ${tr('pendientes','pending')}` : tr('Abrir historial de soporte','Open support history')}
      onClick={e=>{e.stopPropagation();setOpen(v=>!v);}}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>
      {openCount>0 && <span className="gm-support-envelope-count">{openCount>99?'99+':openCount}</span>}
    </button>
    {open && <div className="gm-support-modal-backdrop" onPointerDown={e=>e.stopPropagation()} onClick={()=>setOpen(false)}>
      <section className="gm-support-modal" role="dialog" aria-modal="true" aria-label={tr("Bandeja de soporte","Support inbox")} onClick={e=>e.stopPropagation()}>
        <div className="gm-support-modal-heading"><div><p className="eyebrow">{tr("MENSAJES DE USUARIOS", "USER MESSAGES")}</p><h2>{tr("Soporte", "Support")}</h2></div><button type="button" className="secondary small" onClick={()=>setOpen(false)} aria-label={tr("Cerrar bandeja","Close inbox")}>✕</button></div>
        <SupportPanel userId={userId} isGM={true} language={language}/>
      </section>
    </div>}
  </>;
}

function SupportPanel({ userId, isGM, language }: { userId: string; isGM: boolean; language: 'es'|'en' }) {
  const english = language === 'en';
  const tr = (es: string, en?: string) => translateAppText(language, es, en);
  const [mode, setMode] = useState<'menu' | 'bot' | 'collab' | 'chat'>('menu');
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lines, setLines] = useState<SupportLine[]>([]);
  const [draft, setDraft] = useState('');
  const [botDraft, setBotDraft] = useState('');
  const [botLines, setBotLines] = useState<{from:'bot'|'user';text:string}[]>([
    {from:'bot',text:'¡Hola! ¿Cómo estás? Soy MangoBot y estoy para ayudarte. ¿Qué necesitás saber sobre Mango?'}
  ]);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await supabase().from('support_conversations')
        .select('id,user_id,topic,status,created_at').order('created_at', { ascending: false });
      if (!active) return;
      if (error) { setNotice('No se pudo cargar el soporte. Intentá nuevamente.'); return; }
      const rows = (data ?? []) as SupportThread[];
      if (isGM && rows.length) {
        const ids = [...new Set(rows.map(row => row.user_id))];
        const threadIds = rows.map(row => row.id);
        const [{ data: people }, { data: messages }] = await Promise.all([
          supabase().from('profiles').select('id,display_name,email').in('id', ids),
          supabase().from('support_messages').select('conversation_id,body,created_at').in('conversation_id', threadIds).order('created_at', { ascending: true })
        ]);
        const names: Record<string,string> = {};
        for (const person of people ?? []) names[person.id] = person.display_name || person.email || tr('Usuario','User');
        const subjects: Record<string,string> = {};
        for (const msg of messages ?? []) if (!subjects[msg.conversation_id]) subjects[msg.conversation_id] = msg.body;
        if (active) setThreads(rows.map(row => ({...row,userLabel:names[row.user_id] || 'Usuario',subject:subjects[row.id] || row.topic})));
      } else if (active) setThreads(rows);
    };
    void load();
    const channel = supabase().channel('mango-support-inbox-'+userId)
      .on('postgres_changes',{event:'*',schema:'public',table:'support_conversations'},()=>{void load();})
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages'},()=>{void load();})
      .subscribe();
    return () => { active = false; void supabase().removeChannel(channel); };
  }, [userId, isGM]);

  useEffect(() => {
    if (!selectedId) { setLines([]); return; }
    let active = true;
    const load = async () => {
      const { data, error } = await supabase().from('support_messages')
        .select('id,conversation_id,sender_id,body,created_at')
        .eq('conversation_id', selectedId).order('created_at', { ascending: true });
      if (!active) return;
      if (error) setNotice('No se pudo cargar la conversación.');
      else setLines((data ?? []) as SupportLine[]);
    };
    void load();
    const channel = supabase().channel('mango-support-thread-'+selectedId)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages',filter:'conversation_id=eq.'+selectedId},()=>{void load();})
      .subscribe();
    return () => { active = false; void supabase().removeChannel(channel); };
  }, [selectedId]);

  const selected = threads.find(thread => thread.id === selectedId) ?? null;
  const startConversation = async (topic: 'Soporte'|'Colaboración', firstMessage: string) => {
    setWorking(true); setNotice('');
    const { data, error } = await supabase().from('support_conversations')
      .insert({user_id:userId,topic}).select('id').single();
    if (error || !data?.id) { setNotice('No se pudo iniciar la solicitud. Intentá nuevamente.'); setWorking(false); return; }
    setThreads(current => [{id:data.id,user_id:userId,topic,status:'open',created_at:new Date().toISOString()},...current]);
    const { error: messageError } = await supabase().from('support_messages')
      .insert({conversation_id:data.id,sender_id:userId,body:firstMessage});
    if (messageError) setNotice('La solicitud se creó, pero no se pudo enviar el primer mensaje.');
    setSelectedId(data.id); setMode('chat'); setWorking(false);
  };
  const openSupport = async () => {
    const existing = threads.find(thread => thread.topic === 'Soporte' && thread.status === 'open');
    if (existing) { setSelectedId(existing.id); setMode('chat'); }
    else await startConversation('Soporte','Hola, necesito hablar con soporte de Mango.');
  };
  const sendMessage = async () => {
    const body = draft.trim();
    if (!body || !selectedId || !selected || selected.status !== 'open') return;
    setWorking(true);
    const { error } = await supabase().from('support_messages').insert({conversation_id:selectedId,sender_id:userId,body});
    if (error) setNotice('No se pudo enviar el mensaje. Revisá tu conexión e intentá otra vez.');
    else setDraft('');
    setWorking(false);
  };
  const sendBot = () => {
    const q = botDraft.trim();
    if (!q) return;
    const text = q.toLowerCase();
    let answer = tr('Puedo orientarte sobre las funciones disponibles en Mango. Contame si tu consulta es sobre Negocios, Cuestionarios, Mapa, Archivos o Configuración.','I can guide you through Mango features. Tell me whether your question is about Businesses, Questionnaires, Map, Files, or Settings.');
    if (/cuestion|formulario|encuesta|questionnaire|form/.test(text)) answer = tr('En Negocios, entrá en Cuestionarios. Desde allí podés crear y editar tus formularios, compartir el enlace y revisar las respuestas recibidas.','In Businesses, open Questionnaires to create and edit forms, share a link, and review responses.');
    else if (/negocio|comercio|business/.test(text)) answer = tr('En la pestaña Negocios podés registrar comercios, consultar sus datos y administrarlos desde el listado.','In the Businesses tab, you can register businesses, view their details, and manage them from the list.');
    else if (/mapa|ubicaci|location|map/.test(text)) answer = tr('En Mapa podés consultar las ubicaciones que tu cuenta tiene permiso para ver. Para compartir la tuya, activá la opción correspondiente dentro del mapa.','In Map, you can view the locations your account is allowed to see. To share yours, enable the relevant option in the map.');
    else if (/archivo|documento|file/.test(text)) answer = tr('En Archivos podés cargar, descargar y eliminar documentos de tu espacio privado.','In Files, you can upload, download, and delete documents in your private workspace.');
    else if (/brillo|tema|oscuro|claro|fuente|letra|brightness|theme/.test(text)) answer = tr('En Configuración podés elegir el tema, ajustar el brillo del fondo y modificar el tamaño de los textos.','In Settings, you can choose a theme, adjust background brightness, and change text size.');
    else if (/contraseña|clave|ingresar|password|sign in/.test(text)) answer = tr('Si ya ingresaste, podés cambiar la contraseña desde Mi cuenta. Si no podés entrar, usá “Olvidé mi contraseña” en el inicio.','If you are signed in, you can change your password in My Account. If you cannot sign in, use “Forgot password” on the start screen.');
    else if (/gm|soporte|persona|humano|support/.test(text)) answer = tr('Si necesitás asistencia personal, volvé al menú de Soporte y elegí “Hablar con soporte”. Esa opción le envía un mensaje directamente al GM.','For personal assistance, return to the Support menu and choose “Contact support”. This sends a message directly to the GM.');
    setBotLines(current => [...current,{from:'user',text:q},{from:'bot',text:answer}]);
    setBotDraft('');
  };
  const closeThread = async () => {
    if (!selectedId || !isGM) return;
    const { error } = await supabase().from('support_conversations').update({status:'closed'}).eq('id',selectedId);
    if (error) setNotice('No se pudo cerrar la conversación.');
    else setNotice('Conversación cerrada.');
  };

  return <section className="support-area">
    <div className="panel-heading"><div><p className="eyebrow">{tr("ASISTENCIA", "SUPPORT")}</p><h2>{tr("Soporte", "Support")}</h2></div><span className="count">{isGM ? threads.filter(t=>t.status==='open').length : '24/7'}</span></div>
    {isGM ? <div className="support-inbox">
      {mode === 'chat' && selectedId ? <div className="support-chat">
        <div className="support-chat-top"><button className="secondary" onClick={()=>{setMode('menu');setSelectedId(null);}}>{tr("← Volver", "← Back")}</button><div><strong>{selected?.userLabel || 'Usuario'}</strong><small>{selected?.topic==='Colaboración'?tr('Colaboración','Collaboration'):tr('Soporte','Support')} · {selected?.status === 'closed' ? tr('Cerrada','Closed') : tr('Abierta','Open')}</small></div>{selected?.status==='open'&&<button className="secondary" onClick={()=>void closeThread()}>{tr("Cerrar", "Close")}</button>}</div>
        <div className="support-thread-messages">{lines.map(line=><article key={line.id} className={line.sender_id===userId?'mine':'theirs'}><p>{line.body}</p><small>{new Date(line.created_at).toLocaleString(language==='en'?'en-US':'es-AR')}</small></article>)}</div>
        {selected?.status==='open' ? <form className="support-compose" onSubmit={e=>{e.preventDefault();void sendMessage();}}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={tr('Escribí tu respuesta…','Write your reply…')} maxLength={4000}/><button className="primary" disabled={working||!draft.trim()}>{tr("Enviar", "Send")}</button></form> : <p className="muted">{tr("Esta conversación está cerrada.", "This conversation is closed.")}</p>}
      </div> : <><p className="muted">{tr("Bandeja de conversaciones de los usuarios. Seleccioná una para responder.", "User conversation inbox. Select one to reply.")}</p>
        {threads.length===0 ? <div className="support-empty">{tr("Todavía no hay solicitudes de soporte.", "There are no support requests yet.")}</div> : <div className="support-thread-list">{threads.map(thread=><button key={thread.id} className="support-thread-card" onClick={()=>{setSelectedId(thread.id);setMode('chat');}}><span><strong>{thread.userLabel || 'Usuario'}</strong><small>{new Date(thread.created_at).toLocaleString(language==='en'?'en-US':'es-AR')} · {thread.topic==='Colaboración'?tr('Colaboración','Collaboration'):tr('Soporte','Support')}</small><small className="support-thread-subject">{thread.subject || tr('Consulta de soporte','Support request')}</small></span><span className={'support-status '+(thread.status==='open'?'open':'closed')}>{thread.status==='open'?tr('Abierta','Open'):tr('Cerrada','Closed')}</span></button>)}</div>}
      </>}
    </div> : <>
      {mode === 'menu' && <><p className="support-welcome">{tr("¡Hola! ¿Cómo estás? Soy", "Hello! How are you? I'm")}<strong>MangoBot</strong>{tr("y estoy para ayudarte.", "and I'm here to help.")}</p><p className="muted">{tr("Elegí qué necesitás y te voy a orientar.", "Choose what you need and I'll guide you.")}</p>
        <div className="support-options"><button className="support-option" onClick={()=>setMode('bot')}><strong>{tr("¿Necesitás ayuda con la app?", "Need help with the app?")}</strong><small>{tr("Consultá a MangoBot sobre las funciones de Mango.", "Ask MangoBot about Mango features.")}</small><span>›</span></button><button className="support-option" onClick={()=>setMode('collab')}><strong>{tr("¿Querés trabajar con nosotros?", "Would you like to work with us?")}</strong><small>{tr("Conocé cómo participar en el desarrollo.", "Learn how to contribute to development.")}</small><span>›</span></button><button className="support-option" onClick={()=>void openSupport()} disabled={working}><strong>{tr("Hablar con soporte", "Contact support")}</strong><small>{tr("Contactá directamente al equipo de Mango.", "Contact the Mango team directly.")}</small><span>›</span></button></div>
        {threads.filter(t=>t.status==='open').length>0 && <div className="support-resume"><strong>{tr("Tenés una conversación abierta", "You have an open conversation")}</strong>{threads.filter(t=>t.status==='open').map(t=><button key={t.id} onClick={()=>{setSelectedId(t.id);setMode('chat');}}>{t.topic==='Colaboración'?tr('Colaboración','Collaboration'):tr('Soporte','Support')} · {tr('Retomar conversación','Resume conversation')} ›</button>)}</div>}
      </>}
      {mode === 'bot' && <div className="support-chat"><div className="support-chat-top"><button className="secondary" onClick={()=>setMode('menu')}>{tr("← Volver", "← Back")}</button><strong>{tr("MangoBot · Ayuda con la app", "MangoBot · App help")}</strong></div><div className="support-thread-messages">{botLines.map((line,i)=><article key={i} className={line.from==='user'?'mine':'theirs'}><p>{line.text}</p></article>)}</div><form className="support-compose" onSubmit={e=>{e.preventDefault();sendBot();}}><input value={botDraft} onChange={e=>setBotDraft(e.target.value)} placeholder={tr('Escribí tu consulta…','Write your question…')} maxLength={500}/><button className="primary" disabled={!botDraft.trim()}>{tr("Enviar", "Send")}</button></form></div>}
      {mode === 'collab' && <div className="support-collab"><div className="support-chat-top"><button className="secondary" onClick={()=>setMode('menu')}>{tr("← Volver", "← Back")}</button><strong>{tr("Colaborar con Mango", "Collaborate with Mango")}</strong></div><p>{tr('Mango Intelligence es una aplicación en desarrollo. Por el momento trabajamos a voluntad y las colaboraciones son voluntarias, sin remuneración.','Mango Intelligence is an application in development. For now, we work voluntarily and contributions are unpaid.')}</p><p>{tr('Si te interesa participar, podés enviarnos una solicitud y el GM se pondrá en contacto con vos desde Soporte.','If you are interested in participating, you can send us a request and the GM will contact you through Support.')}</p><div className="support-collab-actions"><button className="secondary" onClick={()=>setMode('menu')}>{tr("Ahora no", "Not now")}</button><button className="primary" disabled={working} onClick={()=>void startConversation('Colaboración','Hola, quiero colaborar con Mango Intelligence. Me gustaría conocer cómo puedo participar.')}>{tr("Quiero colaborar", "I want to collaborate")}</button></div></div>}
      {mode === 'chat' && selectedId && <div className="support-chat"><div className="support-chat-top"><button className="secondary" onClick={()=>setMode('menu')}>{tr("← Volver", "← Back")}</button><div><strong>{tr("Soporte Mango", "Mango Support")}</strong><small>{selected?.status==='closed'?tr('Conversación cerrada','Conversation closed'):tr('El GM recibirá tu mensaje','The GM will receive your message')}</small></div></div><div className="support-thread-messages">{lines.map(line=><article key={line.id} className={line.sender_id===userId?'mine':'theirs'}><p>{line.body}</p><small>{new Date(line.created_at).toLocaleString(language==='en'?'en-US':'es-AR')}</small></article>)}</div>{selected?.status==='open' ? <form className="support-compose" onSubmit={e=>{e.preventDefault();void sendMessage();}}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={tr('Escribí tu mensaje…','Write your message…')} maxLength={4000}/><button className="primary" disabled={working||!draft.trim()}>{tr("Enviar", "Send")}</button></form> : <p className="muted">{tr("El GM cerró esta conversación. Podés volver al menú para iniciar otra.", "The GM closed this conversation. You can return to the menu to start another.")}</p>}</div>}
    </>}
    {notice && <p className="support-notice">{tr(notice)}</p>}
  </section>;
}

function MangoAssistant({language}:{language:'es'|'en'}){
 const english=language==='en';
 const tr=(es:string,en:string)=>translateAppText(language,es,en);
 const [open,setOpen]=useState(false),[question,setQuestion]=useState('');
 useEffect(()=>{const openAssistant=()=>setOpen(true);window.addEventListener('mango:open-assistant',openAssistant);return()=>window.removeEventListener('mango:open-assistant',openAssistant);},[]);
 const [messages,setMessages]=useState<{from:'mango'|'user';text:string}[]>([{from:'mango',text:english?'Hello! I am Mango. I can help you with basic app features.':'¡Hola! Soy Mango. Puedo ayudarte con funciones básicas de la aplicación.'}]);
 useEffect(()=>{setMessages(current=>current.length===1&&current[0].from==='mango'?[{from:'mango',text:english?'Hello! I can help you with basic app features.':'¡Hola! Puedo ayudarte con funciones básicas de la aplicación.'}]:current);},[english]);
 const answer=(raw:string)=>{const q=raw.toLowerCase();if(/cuestion|formulario|encuesta|questionnaire|form/.test(q))return tr('En Negocios, tocá Cuestionarios para crear hasta dos formularios, editar preguntas y opciones, compartir el enlace y consultar las respuestas en Historial de formularios.','In Businesses, open Questionnaires to create up to two forms, edit questions and options, share a link, and review responses in Form History.');if(/negocio|comercio|local|business/.test(q))return tr('En Negocios, elegí Agregar un negocio para cargar un comercio. Después podés buscarlo y consultar sus datos desde el listado.','In Businesses, choose Add a business to register it. You can then find it and view its details in the list.');if(/mapa|ubicaci|location|map/.test(q))return tr('Abrí Mapa desde la navegación inferior. Allí podés consultar las ubicaciones disponibles según los permisos de tu cuenta.','Open Map from the navigation bar. You can view available locations there, depending on your account permissions.');if(/brillo|oscuro|claro|tema|brightness|theme/.test(q))return tr('En Mi cuenta podés elegir el tema claro u oscuro. En el tema oscuro también podés ajustar el brillo del fondo.','In My Account, you can choose the light or dark theme. You can also adjust the background brightness.');if(/letra|fuente|tamaño|texto|font/.test(q))return tr('En Mi cuenta, dentro de Configuración de interfaz, usá Aumento de fuente para ajustar el tamaño de los textos.','In My Account, under Interface Settings, use Font Size to adjust text size.');if(/archivo|documento|file/.test(q))return tr('Entrá en Archivos para subir, descargar o eliminar documentos guardados en tu espacio.','Open Files to upload, download, or delete documents stored in your workspace.');if(/contraseña|clave|ingresar|sesión|password|sign in/.test(q))return tr('Desde Mi cuenta podés cambiar tu contraseña. Si no podés ingresar, usá Olvidé mi contraseña en la pantalla de acceso.','You can change your password in My Account. If you cannot sign in, use Forgot Password on the sign-in screen.');return tr('Puedo responder únicamente consultas básicas sobre cómo usar Mango: Negocios, Cuestionarios, Mapa, Archivos, Mi cuenta y configuración.','I can answer basic questions about using Mango: Businesses, Questionnaires, Map, Files, My Account, and settings.');};
 const send=()=>{const value=question.trim();if(!value)return;setMessages(m=>[...m,{from:'user',text:value},{from:'mango',text:answer(value)}]);setQuestion('');};
 return <div className="mango-assistant">{open&&<section className="mango-assistant-chat" aria-label={tr("Asistente Mango","Mango assistant")}><header><span className="mango-face mini"><i/><b/><em/></span><span><strong>{tr("Mango asistente", "Mango assistant")}</strong><small>{tr("Ayuda básica de la app", "Basic app help")}</small></span><button onClick={()=>setOpen(false)} aria-label={tr("Cerrar", "Close")}>×</button></header><div className="mango-assistant-messages">{messages.map((m,i)=><p className={m.from} key={i}>{m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();send();}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder={tr("¿En qué te ayudo?","How can I help?")} maxLength={240}/><button type="submit" disabled={!question.trim()} aria-label={tr("Enviar", "Send")}>↑</button></form></section>}</div>;
}


function updateRangeFromPointer(e: PointerEvent<HTMLDivElement>) {
  const input = e.currentTarget.querySelector('input[type="range"]') as HTMLInputElement | null;
  if (!input) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const step = Number(input.step || 1);
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const raw = min + ratio * (max - min);
  const next = Math.max(min, Math.min(max, min + Math.round((raw - min) / step) * step));
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, String(next));
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function Brand(){return <div className="brand"><div className="brand-mark">G</div><div><strong>MANGO</strong><span>INTELLIGENCE</span></div></div>}
function errText(e: unknown) {
  const code = e && typeof e === 'object' && 'code' in e ? String((e as {code:unknown}).code) : '';
  const message = e && typeof e === 'object' && 'message' in e ? String((e as {message:unknown}).message) : '';
  if (code === 'over_email_send_rate_limit') return 'Por seguridad, Supabase permite un envío cada 60 segundos. Esperá un minuto antes de volver a solicitar el enlace.';
  if (code === 'invalid_credentials' || message.toLowerCase().includes('invalid login credentials')) return 'El correo o la contraseña no coinciden. Verificá que estés usando la contraseña elegida al crear la cuenta.';
  if (code === 'email_not_confirmed') return 'Esta cuenta todavía requiere confirmar el correo. Revisá la configuración Confirm email de Supabase.';
  if (code === 'user_already_exists' || message.toLowerCase().includes('already registered')) return 'Este correo ya está registrado. Volvé a Ingresar.';
  if (code === 'weak_password') return 'La contraseña es demasiado débil. Usá al menos 8 caracteres.';
  if (message) return message;
  return 'Ocurrió un error inesperado. Intentá nuevamente.';
}
