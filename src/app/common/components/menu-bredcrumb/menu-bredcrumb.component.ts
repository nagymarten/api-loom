import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Params,
  Router,
  RouterModule,
} from '@angular/router';
import { MenuItem } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { filter } from 'rxjs';

@Component({
  selector: 'app-menu-bredcrumb',
  imports: [BreadcrumbModule, RouterModule, CommonModule],
  templateUrl: './menu-bredcrumb.component.html',
  styleUrl: './menu-bredcrumb.component.css',
  standalone: true,
})
export class MenuBreadcrumbComponent implements OnInit {
  breadcrumbModel: MenuItem[] = [];
  breadcrumbHome: MenuItem = {
    icon: 'pi pi-home',
    routerLink: '/',
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.breadcrumbModel = this.buildMenuItems(this.route.root);
      });
  }

  private buildMenuItems(
    route: ActivatedRoute,
    url = '',
    items: MenuItem[] = [],
  ): MenuItem[] {
    const segment = route.snapshot.url.map((s) => s.path).join('/');
    if (segment) {
      url += `/${segment}`;
    }

    const pattern: string | undefined = route.snapshot.data['breadcrumb'];

    if (pattern) {
      // Split the pattern, not the filled label: a name may hold ':' or ' / '.
      const [prefix, ...names] = pattern
        .split(/: | \/ /)
        .map((part) => this.fillParam(part, route.snapshot.params));

      // Path: /pets / GET → Path › /pets › GET
      if (names.length > 1) {
        items.push({
          label: prefix,
          icon: prefix === 'Path' ? 'pi pi-folder' : undefined,
        });
        items.push(...names.map((label) => ({ label })));
      }

      // Models: User → Models › User
      else if (names.length === 1) {
        items.push({
          label: prefix,
          routerLink: url,
          icon: ['References', 'Models'].includes(prefix)
            ? 'pi pi-folder'
            : undefined,
        });
        items.push({ label: names[0], routerLink: url });
      }

      // Default case
      else if (prefix !== 'Home') {
        items.push({ label: prefix, routerLink: url });
      }
    }

    for (const child of route.children) {
      this.buildMenuItems(child, url, items);
    }

    return items;
  }

  private fillParam(part: string, params: Params): string {
    if (!part.startsWith(':')) return part;
    const value: string = params[part.slice(1)];
    return part === ':method' ? value.toUpperCase() : value;
  }
}
