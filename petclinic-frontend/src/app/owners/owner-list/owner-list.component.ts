import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, ParamMap, Router} from '@angular/router';
import {PageEvent} from '@angular/material/paginator';
import {Sort} from '@angular/material/sort';
import {combineLatest, Observable, of, Subject, Subscription} from 'rxjs';
import {catchError, map, startWith, switchMap, tap} from 'rxjs/operators';
import {OwnerService} from '../owner.service';
import {DEFAULT_OWNER_QUERY, OwnerPage, OwnerQuery, PAGE_SIZES} from '../owner-page';

const SORTS = ['name,asc', 'name,desc', 'city,asc', 'city,desc'];

@Component({
  selector: 'app-owner-list',
  templateUrl: './owner-list.component.html',
  styleUrls: ['./owner-list.component.css']
})
export class OwnerListComponent implements OnInit, OnDestroy {
  readonly pageSizes = PAGE_SIZES;
  readonly columns = ['name', 'address', 'city', 'telephone', 'pets'];
  query: OwnerQuery = DEFAULT_OWNER_QUERY;
  lastName = '';
  page: OwnerPage | null = null;
  loadFailed = false;
  private readonly reload = new Subject<void>();
  private subscription: Subscription;

  constructor(private router: Router, private route: ActivatedRoute, private ownerService: OwnerService) {
  }

  // The URL holds the grid's state, so Back, refresh and a shared link show the same page.
  // switchMap: only the latest URL may answer, an earlier request landing late is dropped.
  // reload: a repeated search leaves the URL unchanged, yet must still fetch again.
  ngOnInit() {
    this.subscription = combineLatest([
      this.route.queryParamMap.pipe(map(toQuery)),
      this.reload.pipe(startWith(undefined))
    ]).pipe(
      map(([query]) => query),
      tap(query => {
        this.query = query;
        this.lastName = query.lastName;
      }),
      switchMap(query => this.load(query))
    ).subscribe(page => this.show(page));
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }

  get sortColumn(): string {
    return this.query.sort.split(',')[0];
  }

  get sortDirection(): 'asc' | 'desc' {
    return this.query.sort.split(',')[1] as 'asc' | 'desc';
  }

  searchByLastName(lastName: string) {
    this.navigate({...this.query, lastName, page: 0});
  }

  onSort(sort: Sort) {
    this.navigate({...this.query, sort: `${sort.active},${sort.direction || 'asc'}` as OwnerQuery['sort'], page: 0});
  }

  // MatPaginator already moves pageIndex on a size change so the first visible owner stays on screen.
  onPage(event: PageEvent) {
    this.navigate({...this.query, page: event.pageIndex, size: event.pageSize});
  }

  addOwner() {
    this.router.navigate(['/owners/add']);
  }

  // Owners deleted since a bookmark was made can leave its page past the end.
  private show(page: OwnerPage | null) {
    if (page && page.content.length === 0 && page.totalElements > 0) {
      this.navigate({...this.query, page: Math.ceil(page.totalElements / this.query.size) - 1});
    } else {
      this.page = page;
    }
  }

  private load(query: OwnerQuery): Observable<OwnerPage | null> {
    this.loadFailed = false;
    return this.ownerService.getOwners(query).pipe(catchError(() => {
      this.loadFailed = true;
      return of(null);
    }));
  }

  private navigate(query: OwnerQuery) {
    if (JSON.stringify(query) === JSON.stringify(this.query)) {
      this.reload.next();
      return;
    }
    const unlessDefault = <K extends keyof OwnerQuery>(key: K) =>
      query[key] === DEFAULT_OWNER_QUERY[key] ? null : query[key];
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        lastName: unlessDefault('lastName'),
        page: unlessDefault('page'),
        size: unlessDefault('size'),
        sort: unlessDefault('sort')
      }
    });
  }
}

// A hand-edited URL falls back to the defaults rather than earning a 400.
function toQuery(params: ParamMap): OwnerQuery {
  const page = Number(params.get('page'));
  const size = Number(params.get('size'));
  const sort = params.get('sort');
  return {
    lastName: params.get('lastName') ?? DEFAULT_OWNER_QUERY.lastName,
    page: Number.isInteger(page) && page > 0 ? page : DEFAULT_OWNER_QUERY.page,
    size: PAGE_SIZES.includes(size) ? size : DEFAULT_OWNER_QUERY.size,
    sort: SORTS.includes(sort) ? sort as OwnerQuery['sort'] : DEFAULT_OWNER_QUERY.sort
  };
}
