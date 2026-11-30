# Modelo del dominio — primera y segunda fase

El modelo separa las entidades porque propietarios, oficinas, inmuebles, clientes
y visitas tienen atributos y ciclos de vida distintos. Se identifican con `id`
estable, no con la posición que ocupen en una lista; la referencia del inmueble
es, además, una clave de negocio única. En TypeScript se usan interfaces para
tipar los registros sin duplicar comportamiento; las reglas y operaciones se
centralizan en el servicio de dominio.

```mermaid
classDiagram
  class Owner {
    id
    identification
    name
    phone
    email
  }
  class Office {
    id
    name
    canton
    address
    phone
  }
  class Property {
    id
    reference
    type
    area
    address
    city
    canton
    zone
    description
    mode
    salePrice
    rentPrice
    status
    mainImage
    gallery
    ownerId
    responsibleOfficeId
    keyOfficeId
  }
  class VillaFeatures {
    lotArea
    development
    bedrooms
    bathrooms
    kitchens
    equipment
  }
  class CommercialFeatures {
    accessCount
    conditioned
  }
  class Client {
    id
    identification
    name
    phone
    email
  }
  class Visit {
    id
    propertyId
    clientId
    date
    time
    status
    comment
  }
  Owner "1" --> "0..*" Property : posee
  Office "1" --> "0..*" Property : administra
  Office "0..1" --> "0..*" Property : custodia llaves
  Property "1" *-- "0..1" VillaFeatures : caracteristicas de villa
  Property "1" *-- "0..1" CommercialFeatures : caracteristicas comerciales
  Property "1" --> "0..*" Visit : recibe
  Client "1" --> "0..*" Visit : agenda
```

En la primera fase, las colecciones tipadas de `RealEstateData` conservaron la
demostración local. Para el Back Office de segunda fase, PostgreSQL pasa a ser
el origen de verdad y TypeORM persiste las entidades relacionadas. Los UUID
enlazan los registros; `reference`, identificación, código de contrato, código
de pago y período de pago tienen restricciones únicas. Las visitas enlazan
inmuebles y clientes; las características de inmueble se almacenan como
atributos JSON tipados para permitir diferencias por tipo.

```mermaid
classDiagram
  class OfficeEntity {
    +UUID id
    +string name
    +string city
    +string canton
    +string address
    +string phone
  }
  class OwnerEntity {
    +UUID id
    +string identification
    +string name
    +string phone
    +string email
  }
  class ClientEntity {
    +UUID id
    +string identification
    +string name
    +string phone
    +string email
  }
  class PropertyEntity {
    +UUID id
    +string reference
    +string type
    +decimal area
    +string address
    +string city
    +string canton
    +string zone
    +text description
    +string status
    +string mode
    +decimal salePrice
    +decimal rentPrice
    +string mainImage
    +jsonb gallery
    +jsonb features
  }
  class VisitEntity {
    +UUID id
    +date date
    +time time
    +string status
    +text comment
  }
  class TenantEntity {
    +UUID id
    +string identification
    +string name
    +string phone
    +string email
    +string address
    +string occupation
    +jsonb references
    +string status
  }
  class RentalContractEntity {
    +UUID id
    +string code
    +date startDate
    +date endDate
    +decimal monthlyRent
    +decimal deposit
    +smallint dueDay
    +text conditions
    +text observations
    +string status
  }
  class PaymentEntity {
    +UUID id
    +string code
    +string period
    +date dueDate
    +date paidAt
    +decimal monthlyAmount
    +decimal paidAmount
    +decimal balance
    +string method
    +text proof
    +text observations
    +string status
  }
  class GuaranteeEntity {
    +UUID id
    +decimal receivedAmount
    +decimal balanceToReturn
    +string status
  }
  class GuaranteeMovementEntity {
    +UUID id
    +string type
    +decimal amount
    +text justification
    +date date
  }
  class UserEntity {
    +UUID id
    +string email
    +string passwordHash
    +string role
    +boolean active
    +UUID tenant_id
  }
  OwnerEntity "1" --> "0..*" PropertyEntity
  OfficeEntity "1" --> "0..*" PropertyEntity : oficina responsable
  OfficeEntity "0..1" --> "0..*" PropertyEntity : custodia de llaves
  PropertyEntity "1" --> "0..*" VisitEntity : recibe
  ClientEntity "1" --> "0..*" VisitEntity : solicita
  PropertyEntity "1" --> "0..*" RentalContractEntity : se arrienda
  OwnerEntity "1" --> "0..*" RentalContractEntity : arrienda
  TenantEntity "1" --> "0..*" RentalContractEntity : ocupa
  OfficeEntity "1" --> "0..*" RentalContractEntity : gestiona
  RentalContractEntity "1" --> "0..*" PaymentEntity : genera
  RentalContractEntity "1" --> "0..*" GuaranteeEntity : respalda
  GuaranteeEntity "1" --> "0..*" GuaranteeMovementEntity : historial
  TenantEntity "0..1" --> "0..*" UserEntity : cuenta opcional
```

`RentalContractEntity` preserva el canon convenido y las fechas; cambios al
precio anunciado del inmueble no reescriben los contratos. `PaymentEntity`
impide duplicados por contrato/período y mantiene abono y saldo. Los movimientos
de garantía se registran como historial, mientras la fila de garantía mantiene
el saldo pendiente. Las relaciones de propietarios/oficinas/inmuebles y los
movimientos económicos usan restricciones de clave foránea para evitar bajas
que rompan el historial.

La modalidad determina los precios válidos en las operaciones de inmuebles:
venta requiere precio de venta,
alquiler requiere canon mensual y ambas modalidades requieren los dos. La
referencia del inmueble debe ser única; superficie y precios deben ser positivos.
Un propietario y una oficina pueden relacionarse con varios inmuebles; cada
inmueble tiene exactamente un propietario y una oficina responsable, y puede
tener cero o una oficina de custodia. Cada visita corresponde a un inmueble y
un cliente; ambos pueden acumular muchas visitas.

Los contratos se crean pendientes; al activarlos, una transacción bloquea el
inmueble, comprueba disponibilidad y rechaza intervalos activos superpuestos.
Finalizar o cancelar actualiza el estado del inmueble; finalizar abre el saldo
de la garantía para gestionar su devolución. Un pago parcial actualiza de forma
transaccional el abono acumulado y el saldo. Las contraseñas se guardan con
bcrypt; las rutas administrativas verifican JWT y rol en el backend.

El reporte de ocupación calcula los días de contratos activos o finalizados que
se solapan con el intervalo consultado; intervalos superpuestos de un mismo
inmueble se fusionan antes de calcular el porcentaje para no contar días dos
veces. El reporte se limita a diez años y ambos extremos son inclusivos.
