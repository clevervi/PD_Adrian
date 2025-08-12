
# MODELOS

## Clientes
- ID
- Nombre Completo
- Identificacion
- Direccion
- Telefono
- Correo

## Transacciones
- ID de la transaccion (PK)
- ID_cliente (FK)
- Monto de la transaccion
- Estado de la transaccion
- Tipo de transaccion ENUM
- Fecha y hora de la transaccion DATETIME

## Facturas
- Numero de factura (PK)
- ID_Transaccion (FK)
- Periodo de facturacion
- Monto facturado
- Monto pagado
- Plataforma utilizada ENUM