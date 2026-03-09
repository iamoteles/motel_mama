import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def test_email():
    # Configuración
    SMTP_HOST = "smtp.gmail.com"
    SMTP_PORT = 587
    SMTP_USER = "atencioa@gmail.com"  # ← Cambia esto
    SMTP_PASSWORD = "nlxvagvhctfnxdxr"  # ← Cambia esto (16 caracteres)
    
    # Crear mensaje
    msg = MIMEMultipart()
    msg['Subject'] = "Prueba de configuración - Sistema de Reportes"
    msg['From'] = SMTP_USER
    msg['To'] = SMTP_USER  # Enviarte a ti mismo
    
    body = MIMEText("Este es un email de prueba. Si lo recibes, ¡la configuración funciona! ✅", 'plain')
    msg.attach(body)
    
    try:
        print("🔄 Conectando a Gmail...")
        
        # Usar SMTP estándar de Python
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10)
        
        print("🔐 Iniciando STARTTLS...")
        server.starttls()  # Activar TLS
        
        print("🔑 Autenticando...")
        server.login(SMTP_USER, SMTP_PASSWORD)
        
        print("📧 Enviando email...")
        server.send_message(msg)
        
        print("🔌 Cerrando conexión...")
        server.quit()
        
        print("✅ ¡Email enviado correctamente!")
        print(f"📬 Revisa tu bandeja de entrada: {SMTP_USER}")
        
    except smtplib.SMTPAuthenticationError as e:
        print(f"❌ Error de autenticación: {e}")
        print("\n💡 VERIFICA:")
        print("   1. Generaste la contraseña de aplicación en:")
        print("      https://myaccount.google.com/apppasswords")
        print("   2. Copiaste la contraseña SIN ESPACIOS (16 caracteres)")
        print("   3. Tu email es correcto")
        
    except Exception as e:
        print(f"❌ Error: {type(e).__name__}: {e}")

if __name__ == "__main__":
    test_email()