// Loose on purpose: one editor reads both Swagger 2.0 and OpenAPI 3.x documents.

/** The editor keeps an id on a schema under its own `x-` extension. */
export interface SchemaExtension {
  id?: string;
}

export interface SchemaObject {
  $ref?: string;
  type?: string | string[];
  format?: string | null;
  title?: string;
  name?: string;
  description?: string;
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  additionalItems?: SchemaObject;
  additionalProperties?: SchemaObject;
  allOf?: SchemaObject[];
  oneOf?: SchemaObject[];
  anyOf?: SchemaObject[];
  enum?: string[];
  required?: string[];
  default?: unknown;
  example?: unknown;
  examples?: unknown[];
  nullable?: boolean;
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  style?: string;
  explode?: boolean;
  allowEmptyValue?: boolean;
  allowReserved?: boolean;
  allowAdditionalProperties?: boolean;
  behavior?: string;
  combineType?: string;
  pattern?: string;
  minLength?: number | null;
  maxLength?: number | null;
  minimum?: number | null;
  maximum?: number | null;
  exclusiveMinimum?: number | boolean | null;
  exclusiveMaximum?: number | boolean | null;
  multipleOf?: number | null;
  minItems?: number | null;
  maxItems?: number | null;
  uniqueItems?: boolean;
  minProperties?: number | null;
  maxProperties?: number | null;
  [extension: `x-${string}`]: SchemaExtension | undefined;
}

export interface NamedSchema {
  name: string;
  details: SchemaObject;
}

/** A content type of a request or response body, as the editor lists it. */
export interface ContentEntry {
  contentType: string;
  schema?: SchemaObject | null;
}

export interface MediaTypeObject {
  schema?: SchemaObject;
  example?: unknown;
  examples?: unknown;
}

export interface RequestBodyObject {
  $ref?: string;
  description?: string;
  required?: boolean;
  content?: Record<string, MediaTypeObject>;
}

export interface HeaderObject {
  $ref?: string;
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  schema?: SchemaObject;
  type?: string;
  format?: string;
}

export interface ResponseObject {
  $ref?: string;
  description?: string;
  headers?: Record<string, HeaderObject>;
  content?: Record<string, MediaTypeObject>;
  schema?: SchemaObject;
}

export interface ParameterObject {
  $ref?: string;
  name: string;
  in?: string;
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  schema?: SchemaObject;
  type?: string;
  format?: string;
  default?: unknown;
  example?: unknown;
}

export type SecurityRequirement = Record<string, string[]>;

export interface OperationObject {
  summary?: string;
  description?: string;
  operationId?: string;
  tags?: string[];
  deprecated?: boolean;
  parameters?: ParameterObject[];
  requestBody?: RequestBodyObject;
  responses?: Record<string, ResponseObject>;
  security?: SecurityRequirement[];
}

export type PathItemObject = Record<string, OperationObject>;

export interface ServerVariable {
  default?: string;
  description?: string;
  enum?: string[];
}

export interface ServerObject {
  url?: string;
  description?: string;
  variables?: Record<string, ServerVariable>;
}

export interface OAuthFlow {
  authorizationUrl?: string;
  tokenUrl?: string;
  refreshUrl?: string;
  scopes?: Record<string, string>;
}

export interface SecurityScheme {
  type?: string;
  description?: string;
  name?: string;
  in?: string;
  scheme?: string;
  bearerFormat?: string;
  openIdConnectUrl?: string;
  flows?: Record<string, OAuthFlow>;
}

export interface InfoObject {
  title?: string;
  version?: string;
  summary?: string;
  description?: string;
  termsOfService?: string;
  contact?: { name?: string; url?: string; email?: string };
  license?: { name?: string; url?: string };
}

export interface OpenAPIComponents {
  schemas?: Record<string, SchemaObject>;
  responses?: Record<string, ResponseObject>;
  parameters?: Record<string, ParameterObject>;
  requestBodies?: Record<string, RequestBodyObject>;
  headers?: Record<string, HeaderObject>;
  securitySchemes?: Record<string, SecurityScheme>;
  callbacks?: Record<string, object>;
  pathItems?: Record<string, object>;
}

export interface ExtendedSwaggerSpec {
  swagger?: string;
  openapi?: string;
  info?: InfoObject;
  host?: string;
  basePath?: string;
  schemes?: string[];
  servers?: ServerObject[];
  paths: Record<string, PathItemObject>;
  components?: OpenAPIComponents;
  webhooks?: Record<string, unknown>;
  definitions?: Record<string, SchemaObject>;
  parameters?: Record<string, ParameterObject>;
  responses?: Record<string, ResponseObject>;
  securityDefinitions?: Record<string, SecurityScheme>;
  security?: SecurityRequirement[];
  'x-internal'?: boolean;
}

/** The data behind one row of the schema tree. */
export interface SchemaRow {
  uniqueId?: string;
  name?: string;
  type?: string;
  description?: string;
  isRequired?: boolean;
  editDisabled?: boolean;
  showAddButton?: boolean;
  showReferenceButton?: boolean;
  /** The model that the reference of the row points to. */
  refModel?: string;
  isRootNode?: boolean;
  isReferenceChild?: boolean;
  isSubschemeChild?: boolean;
  isObjArrOrDisc?: boolean;
  isObjectChild?: boolean;
  isChildOfProperties?: boolean;
  childOfSchema?: boolean;
  childOfProperty?: boolean;
}

/** The value of a select option. */
export interface NamedOption {
  name: string;
}

/** What a field handler receives: an input event or the selected value itself. */
export interface FieldEvent {
  target?: { value?: unknown };
}
