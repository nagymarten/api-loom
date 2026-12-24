import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiDataService } from '../../services/api-data.service';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { RouterModule } from '@angular/router';
import { PathRequestPageComponent } from './path-request-page/path-request-page.component';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ParametersComponent } from './parameters/parameters.component';
import { TabsModule } from 'primeng/tabs';
import { ButtonModule } from 'primeng/button';
import { ResponsesComponent } from './responses/responses.component';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { FloatLabelModule } from 'primeng/floatlabel';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import {
  ResponseObject,
  ParameterObject,
  OperationObject,
} from '../../models/swagger.types';
import { sameContent } from '../utils/same-content';

@Component({
  selector: 'app-paths',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    PathRequestPageComponent,
    TranslateModule,
    ToastModule,
    ParametersComponent,
    TabsModule,
    ButtonModule,
    ResponsesComponent,
    InputTextModule,
    TextareaModule,
    FloatLabelModule,
    CommonModule,
    FormsModule,
    ConfirmDialogModule,
  ],
  templateUrl: './paths.component.html',
  styleUrls: ['./paths.component.css'],
  providers: [MessageService, ConfirmationService],
})
export class PathsComponent implements OnInit, OnDestroy {
  apiPath = '';
  method = '';
  responses!: Record<string, ResponseObject>;
  methodDetailsForm!: FormGroup;
  swaggerSubscription!: Subscription;
  activeTab = 'general';
  activeResponseCode = 200;
  responsesArray: {
    code: string;
    description?: string;
    headers?: object;
    bodySchema?: string;
  }[] = [];
  showDeleteButtons = false;
  hoveredResponseCode: string | null = null;
  parameters!: ParameterObject[];
  selectedLanguage = 'en';
  specsVersion: '2.0' | '3.0' | '3.1.0' | '3.0.0' = '2.0';
  @ViewChild(ParametersComponent) private parametersTab?: ParametersComponent;
  @ViewChild(ResponsesComponent) private responsesTab?: ResponsesComponent;
  private shownTexts = { summary: '', operationId: '', description: '' };
  private lastApiPath: string | null = null;
  private lastMethod: string | null = null;
  operationId = '';
  summary = '';
  description = '';
  selectedMethod: OperationObject | null = null;

  private translate = inject(TranslateService);
  private apiDataService = inject(ApiDataService);
  private route = inject(ActivatedRoute);
  private messageService = inject(MessageService);

  constructor(private fb: FormBuilder) {
    const savedLang = localStorage.getItem('language') || 'en';
    this.selectedLanguage = savedLang;
    this.translate.setDefaultLang(savedLang);
    this.translate.use(savedLang);
  }

  ngOnInit(): void {
    this.methodDetailsForm = this.fb.group({
      summary: [''],
      description: [''],
      requestBody: [''],
      responseMessage: [''],
      headers: [''],
      responseBody: [''],
    });
    this.route.paramMap.subscribe((params) => {
      const newApiPath = params.get('path');
      const newMethod = params.get('method');

      const hasChanged =
        this.lastApiPath !== newApiPath || this.lastMethod !== newMethod;

      if (hasChanged) {
        this.saveTyped();
        this.apiPath = newApiPath || '';
        this.method = newMethod || '';

        this.lastApiPath = newApiPath;
        this.lastMethod = newMethod;
        this.fetchMethodDetails();
      }
    });

    // The sidebar can change the operation while this page is open.
    this.swaggerSubscription = this.apiDataService
      .getSelectedSwaggerSpec()
      .subscribe((spec) => {
        const operation =
          spec?.paths?.[this.apiPath]?.[this.method.toLowerCase()];
        if (!operation) return;
        this.showOperationTexts(operation, true);
        this.refreshTabs(operation);
      });
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  tabIndexMap: Record<string, number> = {
    general: 0,
    parameters: 1,
    request: 2,
    responses: 3,
  };

  fetchMethodDetails(): void {
    const swaggerSpec = this.apiDataService.getSelectedSwaggerSpecValue();

    if (!swaggerSpec || !swaggerSpec.paths) {
      console.error('No Swagger spec or paths found.');
      return;
    }

    if (!swaggerSpec.openapi) {
      this.specsVersion = swaggerSpec.swagger as typeof this.specsVersion;
    } else {
      this.specsVersion = swaggerSpec.openapi as typeof this.specsVersion;
    }

    const apiPathObject = swaggerSpec.paths[this.apiPath];

    if (!apiPathObject) {
      return;
    }

    const methodDetails = apiPathObject[this.method.toLowerCase()];

    if (!methodDetails) {
      return;
    }
    this.showOperationTexts(methodDetails);
    this.responses = methodDetails.responses || {};
    this.parameters = methodDetails.parameters || [];

    this.methodDetailsForm.patchValue({
      summary: methodDetails.summary || '',
      description: methodDetails.description || '',
      requestBody: methodDetails.requestBody
        ? JSON.stringify(methodDetails.requestBody, null, 2)
        : '',
    });
    this.setActiveTab('general');
  }

  setResponseData(statusCode: string): void {
    this.activeResponseCode = parseInt(statusCode, 10);
    const response = this.responsesArray.find((r) => r.code === statusCode);

    if (response) {
      this.translate
        .get('PATHS.MESSAGES.NO_HEADERS_DEFINED')
        .subscribe((translatedNoHeaders) => {
          this.methodDetailsForm.patchValue({
            responseMessage: response.description,
            headers: response.headers
              ? JSON.stringify(response.headers, null, 2)
              : translatedNoHeaders,
            responseBody: response.bodySchema,
          });
        });
    }
  }

  async onUpdatePath(): Promise<void> {
    try {
      const swaggerSpec = await this.apiDataService
        .getSelectedSwaggerSpec()
        .toPromise();

      if (!swaggerSpec || !swaggerSpec.paths) {
        console.error('No Swagger spec or paths found.');
        return;
      }

      if (!swaggerSpec.paths[this.apiPath]) {
        const translatedWarnPath = await this.translate
          .get('PATHS.WARNINGS.API_PATH_NOT_FOUND', { apiPath: this.apiPath })
          .toPromise();

        this.messageService.add({
          severity: 'warn',
          summary: await this.translate
            .get('PATHS.WARNINGS.PATH_WARNING_TITLE')
            .toPromise(),
          detail: translatedWarnPath,
          life: 3000,
        });

        swaggerSpec.paths[this.apiPath] = {};
      }

      const apiPathObject = swaggerSpec.paths[this.apiPath];

      if (!apiPathObject[this.method.toLowerCase()]) {
        const translatedWarnMethod = await this.translate
          .get('PATHS.WARNINGS.METHOD_NOT_FOUND', { method: this.method })
          .toPromise();

        this.messageService.add({
          severity: 'warn',
          summary: await this.translate
            .get('PATHS.WARNINGS.METHOD_WARNING_TITLE')
            .toPromise(),
          detail: translatedWarnMethod,
          life: 3000,
        });

        apiPathObject[this.method.toLowerCase()] = {
          summary: '',
          description: '',
          requestBody: {},
          responses: {},
        };
      }

      const methodDetails = apiPathObject[this.method.toLowerCase()];

      if (methodDetails) {
        const formData = this.methodDetailsForm.value;

        // Update method details with form data
        methodDetails.summary = formData.summary || methodDetails.summary;
        methodDetails.description =
          formData.description || methodDetails.description;

        if (formData.requestBody && this.isValidJson(formData.requestBody)) {
          methodDetails.requestBody = JSON.parse(formData.requestBody);
        }

        if (this.activeResponseCode) {
          const responseToUpdate =
            methodDetails.responses![this.activeResponseCode];

          if (responseToUpdate && !('$ref' in responseToUpdate)) {
            responseToUpdate.description =
              formData.responseMessage || responseToUpdate.description;
            responseToUpdate.headers =
              formData.headers && this.isValidJson(formData.headers)
                ? JSON.parse(formData.headers)
                : responseToUpdate.headers;
            responseToUpdate.content = {
              'application/json': {
                schema:
                  formData.responseBody &&
                  this.isValidJson(formData.responseBody)
                    ? JSON.parse(formData.responseBody)
                    : responseToUpdate.content?.['application/json']?.schema,
              },
            };
          }
        }

        swaggerSpec.paths[this.apiPath][this.method.toLowerCase()] =
          methodDetails;

        this.messageService.add({
          severity: 'success',
          summary: await this.translate
            .get('PATHS.WARNINGS.PATH_UPDATED_TITLE')
            .toPromise(),
          detail: await this.translate
            .get('PATHS.WARNINGS.PATH_UPDATED', { apiPath: this.apiPath })
            .toPromise(),
          life: 3000,
        });
      } else {
        console.error(`Error updating path: ${this.apiPath}`);
      }
    } catch (error) {
      console.error('Error updating API path:', error);
    }
  }

  onPathFieldBlur(field: 'summary' | 'operationId' | 'description'): void {
    // The element's own value can differ from an untouched text, for example in its line breaks.
    const value = this[field];
    const swaggerSpec = this.apiDataService.getSelectedSwaggerSpecValue();
    const operation =
      swaggerSpec?.paths?.[this.apiPath]?.[this.method.toLowerCase()];
    if (!swaggerSpec || !operation || (operation[field] ?? '') === value) {
      return;
    }

    // An empty operationId would clash with the other empty ones.
    if (value) {
      operation[field] = value;
    } else {
      delete operation[field];
    }
    this.apiDataService.updateSwaggerSpec(swaggerSpec);
    this.apiDataService.saveSwaggerSpecToStorage(swaggerSpec);

    const toastKeyMap: Record<typeof field, string> = {
      summary: 'SCHEMAS.TOAST.SUMMARY_UPDATED',
      operationId: 'SCHEMAS.TOAST.OPERATIONID_UPDATED',
      description: 'SCHEMAS.TOAST.DESCRIPTION_UPDATED',
    };

    this.messageService.add({
      severity: 'success',
      summary: this.translate.instant(toastKeyMap[field]),
      detail: '',
    });
  }

  /** Saves what was typed without leaving its field. */
  @HostListener('window:pagehide')
  saveTyped(): void {
    try {
      this.parametersTab?.flushUpdate();
      this.responsesTab?.flushUpdate();
      this.onPathFieldBlur('summary');
      this.onPathFieldBlur('operationId');
      this.onPathFieldBlur('description');
    } catch (error) {
      // A failed save is already shown to the user and must not stop the navigation.
      console.error('Error saving the typed text:', error);
    }
  }

  private showOperationTexts(
    operation: OperationObject,
    keepTyped = false,
  ): void {
    this.selectedMethod = operation;
    for (const field of ['summary', 'operationId', 'description'] as const) {
      const isTyped = this[field] !== this.shownTexts[field];
      this.shownTexts[field] = operation[field] || '';
      if (!keepTyped || !isTyped) this[field] = this.shownTexts[field];
    }
  }

  // The tabs edit these objects, so replace them only when something else changed the document.
  private refreshTabs(operation: OperationObject): void {
    const responses = operation.responses || {};
    const parameters = operation.parameters || [];
    if (!sameContent(this.responses, responses)) this.responses = responses;
    if (!sameContent(this.parameters, parameters)) this.parameters = parameters;
  }

  handleParametersChange(updatedParameters: ParameterObject[]): void {
    this.saveParameters(updatedParameters);
  }

  saveParameters(updatedParameters: ParameterObject[]): void {
    const swaggerSpec = this.apiDataService.getSelectedSwaggerSpecValue();

    if (!swaggerSpec || !swaggerSpec.paths) {
      console.error('No Swagger spec or paths found.');
      return;
    }

    const apiPathObject = swaggerSpec.paths[this.apiPath];
    if (!apiPathObject) {
      console.error(`API path '${this.apiPath}' not found.`);
      return;
    }

    const methodDetails = apiPathObject[this.method.toLowerCase()];
    if (!methodDetails) {
      console.error(`HTTP method '${this.method}' not found for this path.`);
      return;
    }

    methodDetails.parameters = updatedParameters;
    this.parameters = updatedParameters;

    this.apiDataService.updateSwaggerSpec(swaggerSpec);
    this.apiDataService.saveSwaggerSpecToStorage(swaggerSpec);
  }

  handleResponsesChange(
    updatedResponses: Record<string, ResponseObject>,
  ): void {
    const swaggerSpec = this.apiDataService.getSelectedSwaggerSpecValue();

    if (!swaggerSpec || !swaggerSpec.paths) {
      console.error('❌ No Swagger spec or paths found.');
      return;
    }

    const apiPathObject = swaggerSpec.paths[this.apiPath];
    if (!apiPathObject) {
      console.error(`❌ API path '${this.apiPath}' not found.`);
      return;
    }

    const methodDetails = apiPathObject[this.method.toLowerCase()];
    if (!methodDetails) {
      console.error(`❌ HTTP method '${this.method}' not found for this path.`);
      return;
    }

    methodDetails.responses = updatedResponses;

    this.apiDataService.updateSwaggerSpec(swaggerSpec);
    this.apiDataService.saveSwaggerSpecToStorage(swaggerSpec);
  }

  toggleDeleteResponses(): void {
    this.showDeleteButtons = !this.showDeleteButtons;
  }

  private isValidJson(jsonString: string): boolean {
    try {
      JSON.parse(jsonString);
      return true;
    } catch {
      return false;
    }
  }

  ngOnDestroy(): void {
    this.saveTyped();
    if (this.swaggerSubscription) {
      this.swaggerSubscription.unsubscribe();
    }
  }
}
