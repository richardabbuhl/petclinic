import {ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {ActivatedRoute, convertToParamMap, ParamMap, Params, Router} from '@angular/router';
import {RouterTestingModule} from '@angular/router/testing';
import {BehaviorSubject, of, Subject, throwError} from 'rxjs';

import {OwnerListComponent} from './owner-list.component';
import {OwnersModule} from '../owners.module';
import {OwnerService} from '../owner.service';
import {Owner} from '../owner';
import {DEFAULT_OWNER_QUERY, OwnerPage} from '../owner-page';

describe('OwnerListComponent', () => {
  let fixture: ComponentFixture<OwnerListComponent>;
  let component: OwnerListComponent;
  let url: BehaviorSubject<ParamMap>;
  let getOwners: jasmine.Spy;
  let navigate: jasmine.Spy;

  const george: Owner = {
    id: 1, firstName: 'George', lastName: 'Franklin', address: '110 W. Liberty St.',
    city: 'Madison', telephone: '6085551023', pets: []
  };
  const pageOf = (owners: Owner[], totalElements = owners.length): OwnerPage =>
    ({content: owners, page: 0, size: 10, totalElements});

  beforeEach(() => {
    url = new BehaviorSubject(convertToParamMap({}));
    getOwners = jasmine.createSpy('getOwners').and.returnValue(of(pageOf([george])));
    TestBed.configureTestingModule({
      imports: [OwnersModule, NoopAnimationsModule, RouterTestingModule],
      providers: [
        {provide: OwnerService, useValue: {getOwners}},
        {provide: ActivatedRoute, useValue: {queryParamMap: url}}
      ]
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(OwnerListComponent);
    component = fixture.componentInstance;
  });

  const openAt = (params: Params) => {
    url.next(convertToParamMap(params));
    fixture.detectChanges();
  };
  const text = (css: string) => fixture.debugElement.query(By.css(css))?.nativeElement.textContent.trim();
  const navigatedTo = () => navigate.calls.mostRecent().args[1].queryParams;

  it('loads the first page of 10, sorted by name, when the URL says nothing', () => {
    openAt({});

    expect(getOwners).toHaveBeenCalledWith(DEFAULT_OWNER_QUERY);
  });

  it('loads the page the URL names', () => {
    openAt({lastName: 'Pot', page: '2', size: '5', sort: 'city,desc'});

    expect(getOwners).toHaveBeenCalledWith({lastName: 'Pot', page: 2, size: 5, sort: 'city,desc'});
  });

  it('falls back to the defaults for a page size or sort the backend would reject', () => {
    openAt({page: '-3', size: '7', sort: 'telephone,asc'});

    expect(getOwners).toHaveBeenCalledWith(DEFAULT_OWNER_QUERY);
  });

  it('shows each owner\'s full name', () => {
    openAt({});

    expect(text('.ownerFullName')).toBe('George Franklin');
  });

  it('a search goes back to the first page, keeping the sort and size', () => {
    openAt({page: '3', size: '5', sort: 'city,asc'});

    component.searchByLastName('Fr');

    expect(navigatedTo()).toEqual({lastName: 'Fr', page: null, size: 5, sort: 'city,asc'});
  });

  it('leaves default values out of the URL', () => {
    openAt({lastName: 'Fr'});

    component.searchByLastName('');

    expect(navigatedTo()).toEqual({lastName: null, page: null, size: null, sort: null});
  });

  it('a new sort goes back to the first page', () => {
    openAt({page: '3'});

    component.onSort({active: 'city', direction: 'desc'});

    expect(navigatedTo()).toEqual(jasmine.objectContaining({page: null, sort: 'city,desc'}));
  });

  it('moving through the paginator puts its page and size in the URL', () => {
    openAt({});

    component.onPage({pageIndex: 1, pageSize: 20, length: 26, previousPageIndex: 0});

    expect(navigatedTo()).toEqual(jasmine.objectContaining({page: 1, size: 20}));
  });

  it('searching again for the same name reloads, though the URL stays the same', () => {
    openAt({lastName: 'Fr'});
    getOwners.calls.reset();

    component.searchByLastName('Fr');

    expect(navigate).not.toHaveBeenCalled();
    expect(getOwners).toHaveBeenCalledTimes(1);
  });

  it('a page past the last one, e.g. from an old bookmark, moves to the last page', () => {
    getOwners.and.returnValue(of({content: [], page: 5, size: 5, totalElements: 12}));

    openAt({page: '5', size: '5'});

    expect(navigatedTo()).toEqual(jasmine.objectContaining({page: 2, size: 5}));
  });

  it('says no owners matched, and hides the paginator, on an empty result', () => {
    getOwners.and.returnValue(of(pageOf([])));

    openAt({lastName: 'Zzz'});

    expect(text('.no-owners')).toBe('No owners with last name starting with "Zzz"');
    expect(fixture.debugElement.query(By.css('mat-paginator'))).toBeNull();
  });

  it('shows a failure as an error, not as an empty result', () => {
    getOwners.and.returnValue(throwError(() => new Error('boom')));

    openAt({});

    expect(text('.owners-error')).toContain('could not be loaded');
    expect(fixture.debugElement.query(By.css('.no-owners'))).toBeNull();
  });

  it('only the latest URL is answered: an earlier page landing late is dropped', () => {
    const firstAnswer = new Subject<OwnerPage>();
    getOwners.and.returnValues(firstAnswer, of(pageOf([george])));
    openAt({});

    openAt({lastName: 'Franklin'});
    firstAnswer.next(pageOf([{...george, id: 2, lastName: 'Davis'}]));

    expect(component.page?.content).toEqual([george]);
  });
});
